---
description: Complete machine-readable reference of every Nadle CLI flag, its alias, type, default, and description, generated from source.
keywords: [nadle, CLI, flags, options, reference, command line, task runner]
---

# CLI Reference

This page lists every Nadle command-line flag. It is generated from Nadle's source
(`packages/nadle/src/core/options/cli-options.ts`), so it always matches the installed version.

## Usage

```bash
nadle [tasks...] [options]
```

- `tasks...` — One or more task names to run, in order. Task names are positional arguments.
  A task may be a bare name (`build`) or workspace-qualified (`docs:build`).
- `options` — Any of the flags listed below.
- `--` — Everything after a bare `--` is passed through verbatim to the underlying task
  (for example `nadle test -- --watch` forwards `--watch` to the test runner).

For flags and exit codes in continuous integration, see [Using Nadle in CI](./guides/ci.md).

## Flags

| Flag                 | Type                                  | Default                                  | Description                                                                                                                                                               |
| -------------------- | ------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--config`, `-c`     | string                                | `<cwd>/nadle.config.{js,mjs,ts,mts}`     | Path to config file                                                                                                                                                       |
| `--list`, `-l`       | boolean                               | `false`                                  | List all available tasks                                                                                                                                                  |
| `--list-workspaces`  | boolean                               | `false`                                  | List all available workspaces                                                                                                                                             |
| `--parallel`         | boolean                               | `false`                                  | Run all specified tasks in parallel regardless of their order, while still respecting task dependencies.                                                                  |
| `--continue`         | boolean                               | `false`                                  | Keep running tasks whose dependencies succeeded after a task fails.                                                                                                       |
| `--dry-run`, `-m`    | boolean                               | `false`                                  | Run specified tasks in dry run mode                                                                                                                                       |
| `--watch`, `-w`      | boolean                               | `false`                                  | Re-run the requested tasks when their inputs change                                                                                                                       |
| `--graph`            | (empty) \| `tree` \| `mermaid`        | —                                        | Print the task dependency graph instead of executing (tree or mermaid)                                                                                                    |
| `--explain`          | string                                | —                                        | Explain why a task runs, what depends on it, and its inputs, instead of executing                                                                                         |
| `--since`            | string                                | —                                        | Run only the requested tasks affected by changes since the given git ref                                                                                                  |
| `--since-dependents` | boolean                               | `false`                                  | With --since, also run the workspaces that depend on a changed workspace                                                                                                  |
| `--strict-names`     | boolean                               | `false`                                  | Require exact task and workspace names: a mistyped or abbreviated name fails with a suggestion instead of being corrected                                                 |
| `--why`              | boolean                               | `false`                                  | Explain each task's cache outcome (hit/miss and what changed)                                                                                                             |
| `--stacktrace`       | boolean                               | `false`                                  | Print stacktrace on error                                                                                                                                                 |
| `--show-config`      | boolean                               | `false`                                  | Print the resolved configuration                                                                                                                                          |
| `--config-key`       | string                                | `undefined`                              | Path to a specific resolved configuration value, using dot/bracket notation                                                                                               |
| `--json`             | boolean                               | `false`                                  | Emit machine-readable JSON instead of human text: from read commands (--list, --list-workspaces, --dry-run, --graph, --explain, --doctor) and as the result of a task run |
| `--footer`           | boolean                               | `on when a TTY and not CI`               | Enables the in-progress summary footer during task execution                                                                                                              |
| `--output`           | `raw` \| `prefixed`                   | `raw`                                    | How task output lines are shown: 'raw' as written, or 'prefixed' with the task label on every line                                                                        |
| `--reporter`         | string                                | `default`                                | Output reporter: a built-in ('default'/'agent') or a plugin-registered reporter name                                                                                      |
| `--no-cache`         | boolean                               | `false`                                  | Disable task caching. All tasks will be executed and their results will not be stored                                                                                     |
| `--cache-dir`        | string                                | `<projectDir>/node_modules/.cache/nadle` | Directory to store task cache results                                                                                                                                     |
| `--clean-cache`      | boolean                               | `false`                                  | Deletes all files in the cache directory. Can be used with --cache-dir to specify a custom location                                                                       |
| `--summary`          | boolean                               | `false`                                  | Print a summary at the end of the run: task durations, critical path, and cache-miss hotspots                                                                             |
| `--doctor`           | boolean                               | `false`                                  | Diagnose project, config, and cache health without executing tasks                                                                                                        |
| `--guide`            | string                                | `undefined`                              | Print the agent guide and its topics offline; give a topic (or topic/section) to print only that page                                                                     |
| `--guide-search`     | string                                | `undefined`                              | Search the guide topics and CLI flags for a word, offline                                                                                                                 |
| `--capabilities`     | boolean                               | `false`                                  | Emit a machine-readable JSON description of CLI flags, tasks, and task configuration schema                                                                               |
| `--exclude`, `-x`    | string[]                              | —                                        | Tasks to exclude from execution                                                                                                                                           |
| `--log-level`        | `error` \| `log` \| `info` \| `debug` | `log`                                    | Set the logging level                                                                                                                                                     |
| `--min-workers`      | string                                | `number of CPUs minus 1`                 | Minimum number of workers (integer or percentage)                                                                                                                         |
| `--max-workers`      | string                                | `number of CPUs minus 1`                 | Maximum number of workers (integer or percentage)                                                                                                                         |

## Exit Codes

| Code | Meaning                                                                                                 |
| ---- | ------------------------------------------------------------------------------------------------------- |
| `0`  | Every requested task succeeded.                                                                         |
| `1`  | A task failed, a usage error (unknown option, invalid or missing option value), or an unexpected error. |
| `2`  | Invalid configuration: config file missing or cannot be loaded, invalid task names or options.          |
| `3`  | A requested task or workspace was not found.                                                            |
| `4`  | The task graph contains a dependency cycle.                                                             |

## JSON Output

Every `--json` document and its top-level fields. Fields are only added within a schema version;
`nadle --capabilities` carries the same list and a JSON Schema for each document under `json`,
and `nadle --guide json-output` prints it offline.

### `list`

`nadle --list --json` prints an array of objects. One object per task.

| Field         | Type         | Description                                                  |
| ------------- | ------------ | ------------------------------------------------------------ |
| `name`        | string       | Task name without its workspace.                             |
| `label`       | string       | Task label, qualified by its workspace when not in the root. |
| `group`       | string\|null | Group shown by --list.                                       |
| `workspace`   | string       | Id of the workspace that declares the task.                  |
| `description` | string\|null | Task description.                                            |
| `dependsOn`   | string[]     | Declared dependencies.                                       |
| `inputs`      | string[]     | Declared inputs as `<type>: <pattern>`.                      |
| `outputs`     | string[]     | Declared outputs as `<type>: <pattern>`.                     |

### `list-workspaces`

`nadle --list-workspaces --json` prints an array of objects. One object per workspace.

| Field    | Type         | Description                                               |
| -------- | ------------ | --------------------------------------------------------- |
| `id`     | string       | Workspace id.                                             |
| `label`  | string       | Workspace label, empty for the root.                      |
| `parent` | string\|null | Id of the nearest enclosing workspace, null for the root. |

### `dry-run`

`nadle <tasks> --dry-run --json` prints one object. The ordered plan of tasks that would run.

| Field   | Type             | Description                                                          |
| ------- | ---------------- | -------------------------------------------------------------------- |
| `plan`  | object[]         | Ordered entries, each with id, label, implicitDependencies and args. |
| `since` | object, optional | With --since: the git ref and the tasks it selected or dropped.      |

### `graph`

`nadle <tasks> --graph --json` prints one object. The dependency graph of the requested tasks.

| Field   | Type     | Description                                                     |
| ------- | -------- | --------------------------------------------------------------- |
| `roots` | string[] | Ids of the requested tasks.                                     |
| `nodes` | object[] | Each node has id, label, dependencies and implicitDependencies. |

### `explain`

`nadle --explain <task> --json` prints one object. Why one task runs and what it depends on.

| Field                    | Type       | Description                                |
| ------------------------ | ---------- | ------------------------------------------ |
| `label`                  | string     | Task label.                                |
| `requestedDirectly`      | boolean    | True when the command line names the task. |
| `pullPaths`              | string[][] | Chains of tasks that pull this task in.    |
| `dependents`             | string[]   | Labels of tasks that depend on it.         |
| `dependencies`           | string[]   | Labels of its direct dependencies.         |
| `transitiveDependencies` | string[]   | Labels of all its dependencies.            |
| `inputs`                 | string[]   | Declared inputs.                           |
| `cachingEnabled`         | boolean    | Whether the task is cached.                |

### `doctor`

`nadle --doctor --json` prints one object. Health checks of the project, config and cache.

| Field     | Type     | Description                                                                                                      |
| --------- | -------- | ---------------------------------------------------------------------------------------------------------------- |
| `checks`  | object[] | Each check has status, message and, for a task, task and suggestions; a missing input shared by tasks has tasks. |
| `summary` | object   | Counts: checks, warnings, errors.                                                                                |

### `error`

`nadle <failing command> --json` prints one object. The failure record, one line on stderr (not stdout) when a command fails under --json or --reporter agent.

| Field         | Type               | Description                                                                      |
| ------------- | ------------------ | -------------------------------------------------------------------------------- |
| `status`      | string             | Always "error".                                                                  |
| `code`        | string             | Stable UPPER_SNAKE failure kind, alias of errorType.                             |
| `errorCode`   | number             | The process exit code.                                                           |
| `errorType`   | string             | The error category name.                                                         |
| `message`     | string             | The error message without styling.                                               |
| `hint`        | string             | One runnable command to recover or learn more.                                   |
| `context`     | object             | The failing input: field, observed, allowed, expected, task, file; may be empty. |
| `task`        | string, optional   | Label of the task that failed.                                                   |
| `file`        | string, optional   | Config file that failed to load.                                                 |
| `line`        | number, optional   | Line in file.                                                                    |
| `suggestions` | string[], optional | Close task names.                                                                |
| `failed`      | object[], optional | When 2+ tasks failed: each with task and repro.                                  |

### `run`

`nadle <tasks> --json` prints one object. The result of a run; task output and status lines go to stderr.

| Field        | Type             | Description                                                                |
| ------------ | ---------------- | -------------------------------------------------------------------------- |
| `version`    | number           | Schema version of this document.                                           |
| `success`    | boolean          | True when the run succeeded.                                               |
| `exitCode`   | number           | The process exit code.                                                     |
| `durationMs` | number           | Wall-clock duration of the run.                                            |
| `totals`     | object           | Task counts per status, plus scheduled.                                    |
| `tasks`      | object[]         | Each task has id, label, status, durationMs, cache and, on failure, error. |
| `summary`    | object, optional | With --summary on success: criticalPath and hotspots.                      |

## Offline Guide

`nadle --guide` prints the agent guide and the list of topics without a project or network access.
`nadle --guide <topic>` prints one topic, `nadle --guide <topic>/<section>` one section, and
`nadle --guide-search <word>` finds topics, sections and flags. Add `--json` for a parsable result.

## Shell Completion

The `completion` command prints a shell completion script (bash, zsh, or fish) to
standard output. Install it by appending the output to your shell profile:

```bash
nadle completion >> ~/.zshrc   # or ~/.bashrc, or your fish config
```

After reloading your shell, pressing TAB completes option flags (when the word starts
with `-`), the values of enum flags such as `--log-level`, and the live task names
defined by your configuration. In shells that can show a description next
to each candidate (such as zsh), task completions include the task's description,
matching what `--list` shows; tasks without a description complete to the bare name.
