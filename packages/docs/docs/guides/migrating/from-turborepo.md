---
description: Migrate a turbo.json pipeline to Nadle — concept mapping, before/after example, and a ready-to-use agent prompt.
keywords: [nadle, migration, turborepo, turbo.json, pipeline, monorepo, migrate]
---

# Migrating from Turborepo

Turborepo orchestrates `package.json` scripts across a monorepo using a `turbo.json`
pipeline. Nadle covers the same ground — task graph, caching, workspace scoping — but the
task bodies and their wiring live in TypeScript instead of being split between `turbo.json`
and each package's scripts.

## How concepts map

| Turborepo                                     | Nadle                                                                                        |
| --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `turbo.json` `tasks` (formerly `pipeline`)    | task definitions in `nadle.config.ts`                                                        |
| `"dependsOn": ["^build"]` (upstream packages) | implicit: upstream [workspace](../../concepts/workspace.md) tasks of the same name run first |
| `"dependsOn": ["build"]` (same package)       | `dependsOn: ["build"]` on the task                                                           |
| `"outputs": ["dist/**"]`                      | [`outputs`](../configuring-task.md) on the task                                              |
| `"inputs": ["src/**"]`                        | [`inputs`](../configuring-task.md) on the task                                               |
| `turbo run build`                             | `nadle build`, see [Run a task across all workspaces](#run-a-task-across-all-workspaces)     |
| per-package `scripts`                         | per-[workspace](../../concepts/workspace.md) `tasks.register`                                |
| remote cache                                  | none: the cache is local only, in `--cache-dir` (see [Remote cache](../ci.md#remote-cache))  |

The `^` upstream-dependency operator needs no keyword: `implicitDependencies` is on by default, so a
workspace task runs after the same-named tasks of the workspaces it depends on. The dependency must be
visible in `package.json`: it was verified with pnpm's `"lib": "workspace:*"`. Only same-package
`dependsOn` needs to be written out, and that is a direct rename.

## Before / after

`turbo.json`:

```json
{
	"tasks": {
		"build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
		"test": { "dependsOn": ["build"] },
		"lint": {}
	}
}
```

`nadle.config.ts` (in the package that owns these tasks):

```ts
import { tasks, ExecTask, Inputs, Outputs } from "nadle";

tasks.register("build", {
	run: ExecTask,
	options: { command: "tsc" },
	inputs: [Inputs.dirs("src")],
	outputs: [Outputs.dirs("dist")]
});

tasks.register("test", {
	run: ExecTask,
	options: { command: "vitest", args: ["run"] },
	dependsOn: ["build"]
});

tasks.register("lint", { run: ExecTask, options: { command: "eslint", args: ["."] } });
```

Declared `inputs`/`outputs` make the result cacheable. To run `build` across the monorepo the way
`turbo run build` did, see the next section. See
[Monorepo](../../getting-started/features/monorepo.md) for workspace setup.

## Run a task across all workspaces

`turbo run build` runs a target in every project. In Nadle, `nadle build` at the repository root does the same: it runs `build` in every workspace that registers it, in workspace dependency order. The root
`nadle.config.ts` does not need to register the task:

```sh
nadle build
```

Register an empty task of the same name in the root config only when you want something more: an aggregate that runs
**after** all workspace tasks, or a shared `dependsOn` for the whole run.

```ts
// nadle.config.ts at the repository root (optional)
import { tasks } from "nadle";

tasks.register("build");
tasks.register("test");
```

The root `nadle.config.ts` file itself must exist, otherwise Nadle exits with code `2`.

In a two-package workspace (`packages/app` depends on `packages/lib` through `"lib": "workspace:*"`),
`nadle build --dry-run` prints the plan below (with the optional root `build` registered):

```text
Execution plan:
> Task packages:lib:build
> Task packages:app:build (after packages:lib:build — implicit)
> Task build (after packages:app:build, packages:lib:build — implicit)
```

The upstream order comes from the workspace dependency, not from any `dependsOn`. See
[Root workspace](../../concepts/workspace.md#root-workspace).

### Cache invalidation without `^build`

Turborepo hashes the upstream task into the dependent's key. Nadle does the same for direct
dependencies: the output fingerprints of the same-named upstream task (implicit edge) or of any
`dependsOn` task join the key, so no output directory has to be listed as an input. Only direct
dependencies count, a workspace without a matching task or edge contributes nothing, and an
upstream task without `outputs` is never part of the key. See
[Dependencies and the cache key](../configuring-task.md#dependencies-and-the-cache-key).

## Commands you will miss

| Turborepo                       | Nadle                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `turbo run build --filter=app`  | `nadle packages:app:build`: a workspace ID plus the task name, here `packages/app`                                                    |
| `turbo run build --filter=!lib` | `nadle packages:app:build packages:lib:build --exclude packages:lib:build`                                                            |
| `turbo run build --affected`    | `nadle packages:app:build packages:lib:build --since main`: only tasks whose workspace changed since the ref, plus their dependencies |
| `turbo run build --dry`         | `nadle build --dry-run`                                                                                                               |
| `turbo run build --graph`       | `nadle build --graph`                                                                                                                 |

Two behaviours differ from what the table suggests:

- `--exclude` removes tasks you name on the command line. When `nadle build` fans out from the root,
  a registered root task makes the workspace tasks its dependencies, and they still run, so list the workspace tasks
  explicitly when you need to leave one out.
- `--since <ref>` filters the tasks you request; a dependent workspace is not added because its
  dependency changed. Request every task you want considered, as above.

## Behaviours to check

These are the points that most often surprise someone arriving from Turborepo.

- **Environment variables.** Turborepo's `env`, `globalEnv` and `passThroughEnv` lists have no counterpart. Nadle hashes only a task's `env` map, not the ambient
  environment. Copy a variable into `env` to make it count; see [`env`](../configuring-task.md#env) and
  the [cache key](../configuring-task.md#cache-key).
- **Remote cache.** There is none. Restore the cache directory with your CI cache instead; see
  [Remote cache](../ci.md#remote-cache).
- **Affected-only CI.** [`--since`](../ci.md#affected-only-runs) with a ref, with a recipe for pull requests.
- **No shell.** `ExecTask` does not expand globs: `args: ["*.json"]` reaches the program as the literal
  text `*.json`. Pass the pattern quoted to a tool that expands it itself, or wrap a package script with
  `NpmTask`, which runs it through the shell. See [Migrating from npm Scripts](./from-npm-scripts.md#commands-run-without-a-shell).
- **Paths.** `inputs`, `outputs` and the command's current directory resolve against the task's
  [`workingDir`](../configuring-task.md#workingdir), by default its workspace directory.
- **Implicit edges.** The workspace edge applies to every same-named task, and a failed upstream task blocks
  its dependents. Opt out per task with [`implicitDependencies: false`](../configuring-task.md#implicitdependencies).
- **Sequential by default.** `nadle a b` runs `a`, then `b`. Add [`--parallel`](../../config-reference.md#parallel) to run them together.
- **Quiet runs.** No option hides the output of successful tasks only; see [`logLevel`](../../config-reference.md#loglevel).

## Migrate with an agent

Paste this prompt into your coding agent with `turbo.json` and the package scripts open:

```text
Convert my Turborepo setup to Nadle.

For each entry in turbo.json's `tasks` (or `pipeline`):
- Create a tasks.register(name, { run: ExecTask, options: { command, args }, ... }) where the
  command/args come from that package's matching package.json script.
- Map "dependsOn": ["x"] (same-package) to dependsOn: ["x"].
- Map "outputs" to outputs: [Outputs.dirs(...)] / Outputs.files(...) and "inputs" to inputs: [Inputs.dirs(...)].
- Do not translate "^build" (upstream) deps: Nadle orders workspace tasks by the workspace
  dependencies in package.json automatically (e.g. "lib": "workspace:*" under pnpm). Check that
  each package lists its workspace dependencies there, and tell me if one is missing.
- Put each package's tasks in that package's nadle.config.ts.
- A root nadle.config.ts is required, but it need not register the tasks: "nadle build" at the root runs the
  task in every workspace that registers it. Register an empty root task (tasks.register("build")) only if I want an
  aggregate that runs last or a shared dependsOn.
- Map --filter to a workspace-qualified task (packages:app:build), --filter=!x to --exclude,
  --affected to --since <ref>, and --dry to --dry-run.

Import only the tasks/helpers you use from "nadle". Show me the files you produced.
```
