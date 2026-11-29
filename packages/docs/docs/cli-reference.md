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
| `--capabilities`     | boolean                               | `false`                                  | Emit a machine-readable JSON description of CLI flags, tasks, and task configuration schema                                                                               |
| `--exclude`, `-x`    | string[]                              | —                                        | Tasks to exclude from execution                                                                                                                                           |
| `--log-level`        | `error` \| `log` \| `info` \| `debug` | `log`                                    | Set the logging level                                                                                                                                                     |
| `--min-workers`      | string                                | `number of CPUs minus 1`                 | Minimum number of workers (integer or percentage)                                                                                                                         |
| `--max-workers`      | string                                | `number of CPUs minus 1`                 | Maximum number of workers (integer or percentage)                                                                                                                         |

## Exit Codes

| Code | Meaning                                                                                  |
| ---- | ---------------------------------------------------------------------------------------- |
| `0`  | Every requested task succeeded.                                                          |
| `1`  | A task failed, or an unexpected error occurred.                                          |
| `2`  | Invalid configuration: config file missing or unloadable, invalid task names or options. |
| `3`  | A requested task or workspace was not found.                                             |
| `4`  | The task graph contains a dependency cycle.                                              |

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
