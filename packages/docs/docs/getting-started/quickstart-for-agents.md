---
description: Dense, copy-pasteable Nadle quickstart for AI agents and scripts. Install, write a config, and run tasks with the most common commands.
keywords: [nadle, quickstart, agent, AI, automation, CLI, task runner, copy-paste]
---

# Quickstart for Agents

A dense, copy-pasteable guide for AI agents and scripts. Every snippet runs verbatim.
For the full flag list see the [CLI Reference](../cli-reference); for config file fields see the [Configuration Reference](../config-reference).

## Requirements

- Node.js 22 or later.
- A `package.json` at the project root.
- In a monorepo, a `nadle.config.ts` at the **root** even when every task lives in a workspace.
  Without it every command, including `nadle --list`, fails with exit code 2 ("No nadle.config.{js,mjs,ts,mts} found").
  A root config with no tasks is enough; workspace configs sit next to each workspace's `package.json`.

## Install

pnpm (recommended):

```bash
pnpm add -D nadle
```

npm:

```bash
npm install -D nadle
```

yarn:

```bash
yarn add -D nadle
```

Verify:

```bash
nadle --version
```

## Minimal config

Create `nadle.config.ts` at the project root:

```typescript
import { tasks } from "nadle";

tasks.register("hello", {
	run: async () => {
		console.log("Hello from Nadle!");
	},
	group: "Greetings",
	description: "Say hello"
});
```

## Register, depend, and run

`tasks.register(name, spec)` defines a task; the spec's keyed fields attach metadata. Use
`dependsOn` to order tasks — dependencies run first.

```typescript
import { tasks } from "nadle";

tasks.register("build", {
	run: async () => {
		console.log("Building...");
	},
	group: "CI",
	description: "Build the project"
});

tasks.register("test", {
	run: async () => {
		console.log("Testing...");
	},
	group: "CI",
	description: "Run tests",
	dependsOn: ["build"]
});
```

Run a task (dependencies run automatically):

```bash
nadle test
```

Run several tasks in order:

```bash
nadle build test
```

## Common invocations

```bash
# Run one or more tasks (positional, in order)
nadle build test

# List every available task
nadle --list          # alias: nadle -l

# Show what would run without executing
nadle --dry-run test  # alias: nadle -m test

# Run only the tasks affected by changes since a git ref
nadle --since main test

# Statically explain why a task runs, what depends on it, and its inputs
nadle --explain test

# Print a summary of executed tasks at the end of the run
nadle --summary build test

# Use the compact, plain reporter built for agents and scripts
nadle --reporter agent build

# Print the task dependency graph instead of executing
nadle --graph

# Diagnose project, config and cache health without running tasks
nadle --doctor

# Print each task's cache outcome (hit or miss, and which file changed) before it runs
nadle --why build

# Fail on a mistyped or abbreviated task name instead of correcting it
nadle --strict-names build
```

## Task names are corrected, not rejected

By default a mistyped or abbreviated task name runs the nearest task. With `build` and `test`
registered, `nadle tst` runs `test` and exits 0; the only sign is a `Resolved tasks:` block
(`tst  → root:test`) before the run. Check that block, or pass `--strict-names`: then the same
typo fails with exit code 3 (`Task tst not found in root workspace. Did you mean test?`).
See [Autocorrection](./features/auto-correction).

## Machine-readable errors

With `--reporter agent` or `--json`, a failure prints a single structured error record to
**stderr** as one JSON line, in addition to the human-readable output. Parse it
to learn what failed without scraping prose. Command-line mistakes (unknown flag, invalid value)
produce the record too:

```jsonc
{ "errorCode": 3, "errorType": "TaskNotFoundError", "message": "Task nope not found in root workspace." }
```

| Field         | Description                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| `status`      | Always `"error"`.                                                                                       |
| `code`        | Stable UPPER_SNAKE name of the failure kind, e.g. `NOT_FOUND`, `VALIDATION_ERROR`, `TASK_FAILED`.       |
| `hint`        | One command line to run next, such as `nadle --list` or `nadle <task> --stacktrace`.                    |
| `context`     | The failing input: `field` (flag or `task`), `observed`, and `allowed` or `expected` for flag values.   |
| `errorCode`   | The process exit code (`1` generic, `2` config, `3` not found, `4` cycle).                              |
| `errorType`   | The error class name.                                                                                   |
| `message`     | The message without colors or other terminal styling.                                                   |
| `task`        | The task concerned: the one that failed, or the one declaring a missing dependency.                     |
| `file`        | The config file that failed to load — present for config load errors.                                   |
| `line`        | The 1-based line in `file`, taken from the error's stack when it has one.                               |
| `suggestions` | Close task names, or the available ones when none is close — present for an unknown task or dependency. |
| `failed`      | Every failed task as `{ task, repro }` — present only when 2+ tasks failed.                             |

With `--continue`, several tasks can fail. `message` and `task` still describe the first
failure; `failed` lists all of them, each with the command that re-runs it:

```jsonc
{
	"errorCode": 1,
	"errorType": "TaskExecutionError",
	"message": "Task a failed: ...",
	"task": "a",
	"failed": [
		{ "task": "a", "repro": "nadle a" },
		{ "task": "b", "repro": "nadle b" }
	]
}
```

Without `--reporter agent` or `--json`, no JSON line is emitted and the human error output is
unchanged. A failing command's own stdout and stderr are not part of the record.

## Machine-readable output (`--json`)

Add `--json` to a read command to get a single, stable JSON document on stdout — no
banner, footer, colors, or run summary, so the output parses cleanly:

```bash
# Every task with its full metadata (name, label, group, description, dependsOn, inputs, outputs, workspace)
nadle --list --json

# All workspaces with their parent
nadle --list-workspaces --json

# The ordered execution plan
nadle build --dry-run --json

# The dependency graph as nodes + roots (the tree/mermaid choice is ignored)
nadle build --graph --json

# A single task's explanation as structured data
nadle --explain test --json
```

`--json` applies to `--list`, `--list-workspaces`, `--dry-run`, `--graph`,
`--explain` (which also lists the task's `dependencies` and `transitiveDependencies`),
`--doctor` (an object with `checks` and a `summary`), and to running tasks (see below).
`--show-config` and `--config-key` already emit JSON. Example
`nadle --list --json` shape:

```json
[
	{
		"name": "test",
		"label": "test",
		"group": "CI",
		"workspace": "root",
		"description": "Run tests",
		"dependsOn": ["build"],
		"inputs": [],
		"outputs": []
	}
]
```

## Discovering capabilities

`nadle --capabilities` prints a single machine-readable JSON document describing what this
version of Nadle can do, then exits without running anything. Use it to discover Nadle's
surface programmatically instead of parsing `--help` or loading the config yourself. The
document is the only output (no banner or footer), so it is safe to pipe into a JSON parser.

```bash
nadle --capabilities
```

The document has four top-level fields:

- `version` — the Nadle version that produced the document (the output of `nadle --version`).
- `flags` — every recognized CLI flag, each with its `name`, `type`, optional `default`,
  optional `choices`, `aliases`, and `description`. This list is derived from the same
  definitions that drive option parsing, so it never drifts from the flags Nadle accepts.
- `tasks` — the tasks discovered from your configuration (the same set as `--list`), each with
  its `id`, `name`, `label`, `workspaceId`, and optional `group` and `description`.
- `config` — a JSON Schema for the task configuration fields you set on a task spec.

```jsonc
{
	"version": "<installed nadle version>",
	"flags": [{ "name": "dry-run", "type": "boolean", "default": false, "aliases": ["m"], "description": "..." }],
	"tasks": [{ "id": "root:build", "name": "build", "label": "build", "workspaceId": "root", "group": "CI" }],
	"config": { "title": "TaskConfiguration", "type": "object", "properties": { "dependsOn": {} } }
}
```

## Next steps

- [CLI Reference](../cli-reference) — every flag, alias, type, and default.
- [Configuration Reference](../config-reference) — config file and `nadle.config.ts` fields.

### Run result

`--json` on a run (`nadle build test --json`) writes one document to stdout when the run ends,
and sends everything else (status lines, task output, `--why` explanations) to stderr. The
exit code is unchanged, so check it and parse stdout:

```bash
nadle build test --json --why 2>/dev/null
```

```json
{
	"version": 1,
	"success": true,
	"exitCode": 0,
	"durationMs": 812,
	"totals": { "scheduled": 2, "executed": 1, "upToDate": 1, "fromCache": 0, "skipped": 0, "failed": 0, "canceled": 0, "blocked": 0, "notStarted": 0 },
	"tasks": [
		{
			"id": "root:build",
			"label": "build",
			"status": "executed",
			"durationMs": 640,
			"cache": { "verdict": "cache-miss", "reasons": ["No previous cache found"] }
		},
		{ "id": "root:test", "label": "test", "status": "up-to-date", "durationMs": null, "cache": { "verdict": "up-to-date", "reasons": [] } }
	]
}
```

Task `status` is one of `executed`, `up-to-date`, `from-cache`, `skipped`, `failed`, `canceled`,
`blocked` or `not-started`. `cache.verdict` is the data `--why` explains. A failed task also has
`error.message`. `--summary` adds `summary.criticalPath` and `summary.hotspots`. A failure before
the run starts (unknown task, bad option) writes no document; read stderr and the exit code.
