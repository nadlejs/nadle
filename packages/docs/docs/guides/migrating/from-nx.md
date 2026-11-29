---
description: Migrate Nx targets and project.json/nx.json to Nadle — concept mapping, before/after example, and a ready-to-use agent prompt.
keywords: [nadle, migration, nx, project.json, nx.json, targets, monorepo, migrate]
---

# Migrating from Nx

Nx describes work as **targets** on projects, configured in `project.json` (per project) and
`nx.json` (defaults and the task graph). Nadle expresses the same targets as tasks in a
`nadle.config.ts` per workspace, with dependencies and caching declared inline.

## How concepts map

| Nx                                            | Nadle                                                                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| target (`build`, `test`, …) in `project.json` | `tasks.register(name, { run: ExecTask, … })`                                                                             |
| `executor` + `options`                        | `ExecTask` with `command`/`args` (or a [reusable task](../registering-task.md#3-reusable-task))                          |
| `dependsOn: ["^build"]` (project deps)        | implicit: upstream [workspace](../../concepts/workspace.md) tasks of the same name run first                             |
| `dependsOn: ["build"]` (same project)         | `dependsOn: ["build"]`                                                                                                   |
| `inputs` / `outputs` (caching)                | [`inputs`](../configuring-task.md) / [`outputs`](../configuring-task.md)                                                 |
| Nx Cloud / remote cache                       | none: the cache is local only, in `--cache-dir` (see [Remote cache](../ci.md#remote-cache))                              |
| project = a directory with `project.json`     | a [workspace](../../concepts/workspace.md)                                                                               |
| `nx run app:build` / `nx build app`           | `nadle packages:app:build` (the workspace ID is its path; see [aliases](../../concepts/workspace.md#labels-and-aliases)) |
| `nx run-many -t build`                        | `nadle build`, see [Run a task across all workspaces](#run-a-task-across-all-workspaces)                                 |

Nx targets usually wrap an executor (`@nx/vite:build`). In Nadle you call the underlying tool
directly through `ExecTask`, or wrap a repeated pattern in your own
[reusable task](../registering-task.md#3-reusable-task).

## Before / after

`project.json`:

```json
{
	"name": "app",
	"targets": {
		"build": {
			"executor": "@nx/js:tsc",
			"options": { "outputPath": "dist/app" },
			"dependsOn": ["^build"],
			"outputs": ["{projectRoot}/dist"]
		},
		"test": { "executor": "@nx/vite:test", "dependsOn": ["build"] }
	}
}
```

`nadle.config.ts` (in the `app` workspace):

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
```

`nadle packages:app:build` replaces `nx build app`; the `^build` ordering comes from the workspace
dependencies in `package.json` (verified with pnpm's `"lib": "workspace:*"`), so it needs no `dependsOn`.
See [Monorepo](../../getting-started/features/monorepo.md) for wiring workspaces together.

## Run a task across all workspaces

`nx run-many -t build` runs a target in every project. In Nadle, `nadle build` at the repository root does the same: it runs `build` in every workspace that registers it, in workspace dependency order. The root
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

Nx hashes the upstream task into the dependent's key. Nadle does the same for direct
dependencies: the output fingerprints of the same-named upstream task (implicit edge) or of any
`dependsOn` task join the key, so no output directory has to be listed as an input. Only direct
dependencies count, a workspace without a matching task or edge contributes nothing, and an
upstream task without `outputs` is never part of the key. See
[Dependencies and the cache key](../configuring-task.md#dependencies-and-the-cache-key).

## Commands you will miss

| Nx                                   | Nadle                                                                                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `nx build app`                       | `nadle packages:app:build`                                                                                                            |
| `nx run-many -t build --exclude=lib` | `nadle packages:app:build packages:lib:build --exclude packages:lib:build`                                                            |
| `nx affected -t build`               | `nadle packages:app:build packages:lib:build --since main`: only tasks whose workspace changed since the ref, plus their dependencies |
| `nx graph`                           | `nadle build --graph`                                                                                                                 |

Two behaviours differ from what the table suggests:

- `--exclude` removes tasks you name on the command line. When `nadle build` fans out from the root,
  a registered root task makes the workspace tasks its dependencies, and they still run, so list the workspace tasks
  explicitly when you need to leave one out.
- `--since <ref>` filters the tasks you request; a dependent workspace is not added because its
  dependency changed. Request every task you want considered, as above.

## Behaviours to check

These are the points that most often surprise someone arriving from Nx.

- **Environment variables.** Nx's environment-variable inputs have no counterpart. Nadle hashes only a task's `env` map, not the ambient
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

Paste this prompt into your coding agent with `nx.json` and the relevant `project.json` open:

```text
Convert my Nx targets to Nadle.

For each target in each project.json:
- Create tasks.register(name, { run: ExecTask, options: { command, args }, ... }).
- Resolve the executor to the real CLI it runs (e.g. @nx/vite:test -> vitest run, @nx/js:tsc -> tsc)
  and put that in command/args. If you can't resolve an executor, leave a TODO and ask me.
- Map same-project "dependsOn": ["x"] to dependsOn: ["x"].
- Map "inputs"/"outputs" to Inputs.dirs/files(...) and Outputs.dirs/files(...).
- Do not translate "^build" (upstream project) deps: Nadle orders workspace tasks by the
  workspace dependencies in package.json automatically (e.g. "lib": "workspace:*" under pnpm).
  Check that each project lists its workspace dependencies there, and tell me if one is missing.
- Put each project's tasks in that project's directory as nadle.config.ts (it becomes a workspace).
- A root nadle.config.ts is required, but it need not register the tasks: "nadle build" at the root runs the
  task in every workspace that registers it. Register an empty root task (tasks.register("build")) only if I want an
  aggregate that runs last or a shared dependsOn.
- Map "nx affected" to --since <ref> and "--exclude" to --exclude, naming workspace tasks as
  packages:app:build.

Import only what you use from "nadle". Show me the files you produced.
```
