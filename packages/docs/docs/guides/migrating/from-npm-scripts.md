---
description: Migrate a package.json scripts block to a nadle.config.ts — mapping table, before/after example, and a ready-to-use agent prompt.
keywords: [nadle, migration, npm scripts, package.json, migrate, npm run]
---

# Migrating from npm Scripts

A `package.json` `scripts` block is a flat list of shell commands keyed by name. Nadle gives
each of those scripts a real task with a dependency graph, caching, and workspace awareness.
This guide maps the common patterns and ends with a [prompt](#migrate-with-an-agent) you can
hand to a coding agent to do the conversion for you.

## How concepts map

| npm scripts                                | Nadle                                                                         |
| ------------------------------------------ | ----------------------------------------------------------------------------- |
| `"build": "tsc"`                           | `tasks.register("build", { run: ExecTask, options: { command: "tsc" } })`     |
| `"test": "vitest run"`                     | a task whose `run` is `ExecTask` with `command: "vitest"`, `args: ["run"]`    |
| `npm run lint && npm run build` (chained)  | one task with `dependsOn: ["lint"]` — Nadle orders them                       |
| `pre`/`post` hooks (`prebuild`)            | an explicit dependency via [`dependsOn`](../configuring-task.md#dependson)    |
| `npm run a & npm run b` (parallel)         | two independent tasks, run with `nadle a b --parallel`                        |
| workspace scripts (`npm run build -w pkg`) | a per-[workspace](../../concepts/workspace.md) task, run as `nadle pkg:build` |
| recursive scripts (`pnpm -r test`)         | `nadle test` at the root runs `test` in every workspace that registers it     |

To migrate gradually instead, see [Adopt Nadle gradually](../adopting-gradually.md) and
[Move one script at a time](#move-one-script-at-a-time).

The big shift: chains and `pre`/`post` hooks become **declared dependencies** instead of
shell `&&`. Nadle then schedules them, runs each at most once, and caches results.

## Before / after

`package.json`:

```json
{
	"scripts": {
		"clean": "rimraf dist",
		"prebuild": "npm run clean",
		"build": "tsc",
		"test": "vitest run",
		"check": "npm run build && npm run test"
	}
}
```

`nadle.config.ts`:

```ts
import { tasks, ExecTask } from "nadle";

tasks.register("clean", { run: ExecTask, options: { command: "rimraf", args: ["dist"] } });

tasks.register("build", {
	run: ExecTask,
	options: { command: "tsc" },
	dependsOn: ["clean"] // was the `prebuild` hook
});

tasks.register("test", { run: ExecTask, options: { command: "vitest", args: ["run"] } });

tasks.register("check", {
	dependsOn: ["build", "test"] // was `npm run build && npm run test`
});
```

`nadle check` now runs `clean → build` and `test`, then `check`, skipping anything already
cached. See [Registering Task](../registering-task.md) and
[Configuring Task](../configuring-task.md) for the full spec.

::: tip
Scripts that just call the package manager (`npm install`, `npm publish`) can use the
[`NpmTask`](../../api/index/variables/NpmTask.md) helper instead of `ExecTask` —
`{ run: NpmTask, options: { args: ["publish"] } }`.
:::

## Move one script at a time

You do not have to convert every script at once. A task can run an existing package script
through the package manager, so you can wrap scripts first and replace their bodies later.

`package.json` stays as it is:

```json
{
	"scripts": {
		"lint": "eslint . && prettier --check .",
		"build": "tsc"
	}
}
```

`nadle.config.ts` wraps `lint` and converts `build`:

```ts
import { tasks, NpmTask, ExecTask } from "nadle";

// Runs `npm run lint`, shell operators and all, and prints its output.
tasks.register("lint", { run: NpmTask, options: { args: ["run", "lint"] } });

tasks.register("build", { run: ExecTask, options: { command: "tsc" }, dependsOn: ["lint"] });
```

Use `PnpmTask` with `pnpm`, or `ExecTask` with `command: "yarn"` and `args: ["run", "lint"]` for yarn.
A wrapped task takes part in the graph like any other: it can be a `dependsOn` target, and other
tasks can depend on it. When you are ready, replace its `run` and `options` with a native task
and leave the name alone, so `dependsOn` entries and CI commands keep working.

`ExecTask` does not use a shell. `&&`, `||`, `;`, pipes, redirects, quotes and globs written in
`args` reach the program as plain text and do not behave as they did in the script. Keep such
scripts wrapped, or split them into tasks joined by `dependsOn`.

### What `npm create nadle` does

The scaffolder applies the same rules and prints one line per script with its fate:

| Script shape                                     | Result                                                    |
| ------------------------------------------------ | --------------------------------------------------------- |
| a single plain command (`tsc`, `vitest run`)     | a native task (`ExecTask`, `NodeTask`, `DeleteTask`, ...) |
| `a && b`, `run-s a b`, `run-p a b`               | a task with `dependsOn: ["a", "b"]`                       |
| `npm run a && node b.js`                         | a task that depends on `a` and runs `b.js`                |
| `pre<name>` that is convertible                  | a task, added to the `dependsOn` of `<name>`              |
| shell syntax, several commands, inline env vars  | a wrapper that runs `<pm> run <script>`                   |
| lifecycle, watcher, release, `post<name>` script | skipped and listed, left in `package.json`                |

Watchers (`dev`, `vitest`, `tsc -w`, `--watch`) and publish, release or deploy scripts are never
converted. Converted tasks have no `inputs` or `outputs`, so nothing is cached yet, and a
`turbo.json` is not read. The last lines the scaffolder prints, under "Still needs hand work",
list the tasks to cache, the wrapped scripts and the scripts left in `package.json`.

Task names cannot contain a colon, because it separates workspaces, so `build:docs` becomes
`build-docs`. Every rename is listed, and the original script keeps its name in `package.json`.
A wrapped script whose `pre`/`post` hooks the package manager runs is not linked to them,
so they are not run twice.

With `--wrap` it wraps every script and converts nothing. It edits `package.json` only with
`--rewrite-scripts`, which points natively converted scripts at nadle (`"build": "nadle build"`)
after printing the diff, and never a wrapped one (a wrapper that calls `npm run build` would call
itself). See [Adopt Nadle gradually](../adopting-gradually.md).

## Scripts with colons

Script families such as `lint:format`, `lint:types` and `test:unit` are common, and a
regular-expression script (`pnpm "/lint:/"`) runs a whole family. A nadle task name cannot
contain a colon, because the colon separates the workspace from the task name
(`packages:app:build`). Register each member with a dash instead of the colon:
`lint:format` becomes `lint-format`. Registering the colon form fails and the error suggests
the dash form.

`package.json`:

```json
{
	"scripts": {
		"lint": "pnpm \"/lint:/\"",
		"lint:format": "prettier --check .",
		"lint:types": "tsc --noEmit"
	}
}
```

`nadle.config.ts`, with the family as one aggregate task:

```ts
import { tasks, ExecTask } from "nadle";

tasks.register("lint-format", { run: ExecTask, options: { command: "prettier", args: ["--check", "."] } });
tasks.register("lint-types", { run: ExecTask, options: { command: "tsc", args: ["--noEmit"] } });

tasks.register("lint", { dependsOn: ["lint-format", "lint-types"] }); // was `pnpm "/lint:/"`
```

`nadle lint` runs both members, then the aggregate.
To run the family without an aggregate task, use a [glob](../executing-task.md) on the task
name: `nadle "lint-*"` runs every task whose name starts with `lint-`, so a new member joins
the family without editing a list. Quote the pattern so the shell does not expand it.

Nothing resolves the colon form (`nadle lint:format` reads `lint` as a workspace), so update
CI configs and docs that use the old names.

## Commands run without a shell

`ExecTask` starts the program directly, so a glob in `args` is not expanded. This task prints the
literal text, not a file list:

```ts
tasks.register("show", { run: ExecTask, options: { command: "echo", args: ["*.json"] } });
// prints: *.json
```

Two ways to get the expansion back:

- Give the pattern to a tool that expands it itself. `node --test "*.test.js"` works as
  `{ command: "node", args: ["--test", "*.test.js"] }`.
- Wrap the package script with `NpmTask`, which runs it through the shell. With
  `"globs": "echo *.json"` in `package.json`, `{ run: NpmTask, options: { args: ["run", "globs"] } }` prints
  the expanded file names.

Inline variables (`NODE_ENV=production tsc`) are shell syntax as well. Use the task's
[`env`](../configuring-task.md#env) field. Tasks named on one command line run in order unless you add
[`--parallel`](../executing-task.md#running-multiple-tasks), and the cache key sees only `env`, not the
ambient environment (see the [cache key](../configuring-task.md#cache-key)).

## Filtering workspaces

`pnpm -F` selects workspaces by package name or path. Nadle takes the same selectors in the
workspace part of a task reference. Quote a pattern so the shell does not expand it.

| pnpm                                    | Nadle                                                |
| --------------------------------------- | ---------------------------------------------------- |
| `pnpm -F b build`                       | `nadle b:build` (package name or unique suffix)      |
| `pnpm -F @scope/b build`                | `nadle @scope/b:build`                               |
| `pnpm -r --filter "./packages/*" build` | `nadle "packages:*:build"`                           |
| `pnpm -r build`                         | `nadle "*:build"` (every workspace that has `build`) |

An ambiguous suffix (two workspaces ending in `core`) lists the candidates and fails; use
the full id. Dependency filters such as `--filter b...` have no equivalent.

## Flags typed after `pnpm <script>`

Once a script is a nadle invocation, anything you type after the script name is appended to
that command line, so nadle parses it. With `"test": "nadle test --continue"`:

| You type               | What nadle sees                    | Result                                    |
| ---------------------- | ---------------------------------- | ----------------------------------------- |
| `pnpm test --parallel` | `nadle test --continue --parallel` | A nadle option: nadle reads it            |
| `pnpm test --quick`    | `nadle test --continue --quick`    | Unknown option: nadle exits with an error |
| `pnpm test quick`      | `nadle test --continue quick`      | `quick` is a task name; not found, exit 3 |
| `pnpm test -- --quick` | `nadle test --continue -- --quick` | `--quick` is forwarded to the `test` task |

A flag reaches the task only after a bare `--`
([argument passthrough](../executing-task.md)). Before it, nadle's strict option parsing
applies, so a misspelled or task-specific flag is rejected rather than ignored. If the script
itself ends with `--` (`"test": "nadle test --continue --"`), every flag typed after the
script name is forwarded to the task, and a flag meant for nadle (`--parallel`) is forwarded
too, so nadle no longer reads it.

Forwarding is the fragile route. Prefer one script per variant, each with its own fixed flags:

```json
{
	"scripts": {
		"test": "nadle test --continue",
		"test:quick": "nadle test --continue -- --project quick"
	}
}
```

::: info Note
Verified with pnpm 11 and the nadle CLI. Other package managers may pass the `--` you type differently;
this was not checked.
:::

## Migrate with an agent

Paste this prompt into your coding agent with both files open:

```text
Convert my package.json `scripts` block into a nadle.config.ts at the project root.

Rules:
- One `tasks.register(name, { run: ExecTask, options: { command, args } })` per script.
- Split each script string into `command` (first token) and `args` (the rest, as an array).
- Replace `&&` chains and `pre`/`post` hooks with `dependsOn` arrays — do NOT keep the `&&`.
- For scripts that only invoke npm (e.g. "npm publish"), use NpmTask with options.args instead.
- Import only the tasks you use from "nadle".
- Leave package.json scripts in place; just add the equivalent nadle.config.ts.

Show me the resulting nadle.config.ts.
```
