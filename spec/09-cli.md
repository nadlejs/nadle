# 09 — CLI Interface

Nadle is invoked from the command line as `nadle [tasks...] [options]`.

## Command Structure

```
nadle [tasks...] [options]
```

- `tasks` — zero or more task names or task identifiers to execute.
- If no tasks are specified and stdin is a TTY, Nadle enters interactive task selection.
- If there is no task to run in a non-interactive context, nothing is executed and the exit
  code is `0`, but the run is **not** reported as a successful run: no "RUN SUCCESSFUL"
  summary is printed. Instead one message names the cause:
  - no task was given at all (the message says no tasks were specified and points to the list
    option); or
  - every requested task was removed by `--exclude`. When more than one name was excluded
    the message adds that `--exclude` takes every name that follows it (so `-x a b`
    excludes both), and suggests writing `-x a,b` and putting the tasks first.

### Glob Task Selection

A task name (the name segment, after any workspace qualifier) may be a glob pattern — any input
containing `*`, `?`, `[`, `]`, `{`, `}`, or `!`. Patterns are matched against the registered task
names of the resolved workspace:

- An unqualified pattern (e.g. `build*`) matches task names in the target workspace; if none match
  there, the root workspace is tried as a fallback.
- A workspace-qualified pattern (e.g. `backend:build*`) matches only within that workspace.
- A workspace qualifier may itself contain `*` (e.g. `*:build*`); see
  [Workspace Wildcard](07-workspace.md#workspace-wildcard).
- A pattern that matches no task is an error (exit code 3) — patterns never silently expand to
  nothing.

Glob patterns apply equally to the `--exclude` option. Because task names never contain glob
characters, an input is treated as a glob if and only if it contains one.

### Task Name Resolution

Each task name and each workspace qualifier given on the command line (as a task or to
`--exclude`) is resolved against the registered names. There are two modes:

- **Default (autocorrect).** An exact name matches as is. A workspace qualifier is first
  looked up by package name and by unique path suffix (see
  [Addressing a Workspace](07-workspace.md#addressing-a-workspace)). Otherwise a single close match, such
  as a typo or an abbreviation of the initials of a hyphenated name, is accepted and the run
  reports what it was resolved to. Several close matches, or none, is an error that lists the
  suggestions (exit code 3).
- **Strict (`--strict-names`).** Only an exact name matches. A name that autocorrect would
  have corrected is an error (exit code 3) whose message carries the same "Did you mean"
  suggestion and says that names must match exactly. Nothing runs. The fallback to the root
  workspace for an unqualified name and the package-name and path-suffix lookup of a workspace
  qualifier are documented lookup rules, not corrections, so they still apply. Glob patterns are unaffected.

Strict mode is opt-in and off by default, so existing invocations behave as before. It exists
for pipelines and automated callers, where a mistyped name that silently runs a different task
would stay green.

### Argument Passthrough

Arguments after the first bare `--` are not parsed as Nadle options; they are captured
verbatim and passed through to tasks.

```
nadle <tasks...> [options] -- <args...>
```

Rules:

- Passthrough arguments are delivered only to tasks explicitly requested on the command
  line (including tasks matched by a glob pattern). Dependency tasks never receive them.
- Every requested task receives the same arguments. When more than one requested task
  will receive arguments, an informational notice is logged.
- Task runners access the arguments via the runner context (`passthroughArgs`).
  Exec-based builtin tasks append them to their underlying command.
- Passthrough arguments participate in the cache key of requested tasks; an invocation
  with arguments is never served from a cache entry produced without them. Dependency
  task cache keys are unaffected.
- Strict option parsing still applies before `--`: unknown Nadle flags remain an error.
- Dry run annotates requested tasks with the arguments they would receive.

## Flags

### Execution Options

| Flag                 | Alias | Type     | Default | Description                                                           |
| -------------------- | ----- | -------- | ------- | --------------------------------------------------------------------- |
| `--parallel`         |       | boolean  | `false` | Run all specified tasks in parallel while respecting dependencies.    |
| `--exclude`          | `-x`  | string[] |         | Tasks to exclude from execution. Supports comma-separated values.     |
| `--continue`         |       | boolean  | `false` | Keep running tasks whose dependencies succeeded after a failure.      |
| `--no-cache`         |       | boolean  | `false` | Disable task caching. All tasks execute and results are not stored.   |
| `--clean-cache`      |       | boolean  | `false` | Delete all files in the cache directory.                              |
| `--list`             | `-l`  | boolean  | `false` | List all available tasks.                                             |
| `--list-workspaces`  |       | boolean  | `false` | List all available workspaces.                                        |
| `--dry-run`          | `-m`  | boolean  | `false` | Show execution plan without running tasks.                            |
| `--watch`            | `-w`  | boolean  | `false` | Re-run the requested tasks when their declared inputs change.         |
| `--graph`            |       | string   | `tree`  | Print the dependency graph instead of executing. `tree`/`mermaid`.    |
| `--explain`          |       | string   |         | Explain a single task (why it runs, dependents, inputs); no run.      |
| `--since`            |       | string   |         | Run only the requested tasks affected by changes since a git ref.     |
| `--since-dependents` |       | boolean  | `false` | With `--since`, also run workspaces that depend on a changed one.     |
| `--show-config`      |       | boolean  | `false` | Print the resolved configuration.                                     |
| `--config-key`       |       | string   |         | Path to a specific config value (dot/bracket notation).               |
| `--json`             |       | boolean  | `false` | Emit machine-readable JSON from read commands and run results.        |
| `--doctor`           |       | boolean  | `false` | Diagnose project, config, and cache health; no execution.             |
| `--capabilities`     |       | boolean  | `false` | Emit a machine-readable JSON description of flags, tasks, and config. |
| `--guide`            |       | string   |         | Print the shipped agent guide, or one topic of it; no project needed. |
| `--guide-search`     |       | string   |         | Search guide topics and flags for a word; no project needed.          |
| `--stacktrace`       |       | boolean  | `false` | Print full stacktrace on error.                                       |

`--continue` changes only which tasks are admitted after a failure: a task whose
dependencies all succeeded still runs, a task blocked by a failed dependency still does
not, and the run still fails with a non-zero exit code. See
[03-scheduling.md](03-scheduling.md) for the admission rules and
[13-reporting.md](13-reporting.md) for the resulting summary.

### General Options

| Flag             | Alias | Type    | Default                                  | Description                                                                               |
| ---------------- | ----- | ------- | ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| `--config`       | `-c`  | string  | `nadle.config.{js,mjs,ts,mts}`           | Path to config file.                                                                      |
| `--cache-dir`    |       | string  | `<projectDir>/node_modules/.cache/nadle` | Directory to store cache results.                                                         |
| `--log-level`    |       | string  | `"log"`                                  | Logging level. Choices: `error`, `log`, `info`, `debug`.                                  |
| `--reporter`     |       | string  | `"default"`                              | Output reporter: a built-in (`default`/`agent`) or a plugin-registered reporter name.     |
| `--output`       |       | string  | `"raw"`                                  | Task output lines: `raw` as written, or `prefixed` with the task label. See 13-reporting. |
| `--min-workers`  |       | string  | `availableParallelism - 1`               | Minimum workers (integer or percentage).                                                  |
| `--max-workers`  |       | string  | `availableParallelism - 1`               | Maximum workers (integer or percentage).                                                  |
| `--footer`       |       | boolean | on when a TTY and not CI                 | Enable the live progress footer during execution.                                         |
| `--summary`      |       | boolean | `false`                                  | Print profiling insights at the end: slow-task table, critical path, cache-miss hotspots. |
| `--strict-names` |       | boolean | `false`                                  | Require exact task and workspace names; fail with a suggestion instead of autocorrecting. |
| `--why`          |       | boolean | `false`                                  | Explain each task's cache outcome (hit/miss and changes).                                 |

### Miscellaneous

| Flag        | Alias | Description          |
| ----------- | ----- | -------------------- |
| `--help`    | `-h`  | Show help.           |
| `--version` | `-v`  | Show version number. |

The help text opens, right after the one-line summary, with two or three runnable examples,
before any option. It ends with one line for programs and agents (it names the machine-readable
options, the guide option and the address of the agent-facing documentation), a pointer to the
fields of each JSON mode, and the table of exit codes (see Exit Codes). `completion --help`
also shows an example.

## Usage Errors

A command line the parser cannot accept is a **usage error**: an unknown flag, a flag given an
invalid value (including a value outside a flag's allowed choices), or a flag missing its value.

Rules:

- Nothing is executed; no task, handler or reporter runs.
- The diagnostic is a single line on the error stream. The full help text is **not** printed.
- An unknown flag names the flag as the user spelled it. When a known flag is close to it,
  the line adds a "Did you mean" suggestion (for a negated boolean such as `--no-cache`, the
  suggestion is the negated form).
- An invalid value names the flag, the offending value and, for an enumerated flag, the allowed
  values.
- The line ends with a pointer to the help option.
- The exit code is `1`, the generic failure code. This is the code Nadle has always used for a
  rejected command line; it is distinct from the configuration-error code (`2`) used for
  invalid configuration found after parsing.

Example: `nadle build --no-chache` prints
`Unknown option --no-chache. Did you mean --no-cache? Run nadle --help for all options.`
and exits with `1`.

## Shell Completion

The `completion` command prints a shell completion script to standard output for the
detected shell (bash, zsh, or fish). The user installs it by sourcing the output
(e.g. `nadle completion >> ~/.zshrc`).

Once installed, pressing TAB completes:

- **task names** — the labels of all tasks registered by the live configuration
  (discovered by loading the config, exactly as `--list` does), and
- **option flags** — the known CLI flags, offered when the word being completed starts with
  `-` (hidden flags excluded), and
- **option values** — the allowed values of an enumerated flag, offered when the word follows
  that flag; task names are not offered there. A flag whose value is optional (a bare
  `--graph`) offers both its values and task names.

When the active shell can render a description alongside each candidate (such shells
accept a `value:description` pairing), task completions carry the task's description so
the menu shows the same context as `--list`. Tasks without a description, and shells
that cannot display descriptions, complete to the bare task name. The description is the
only annotation; no other metadata is attached. For a shell that uses the pairing, every
candidate has the pairing separator escaped inside its name, whether or not it carries a
description (task labels of workspace tasks contain it).

`nadle completion --help` prints usage for the completion command, not the script.
An unknown flag given to the `completion` command is rejected like on the default command: the
unknown-option message goes to standard error, no script is printed, and the exit code is `1`.

Completion discovers task names dynamically from the current project, so it always
reflects the tasks actually defined. The completion command and the completion
callback produce no other output (no banner, footer, or logs).

## Guide

The guide ships with the program and is read through it, with no network, project or
configuration. The commands below print a result and exit `0`; they run before any
project is resolved.

- `--guide` prints the agent guide, followed by the list of topics, each with a one-line summary.
- `--guide <topic>` prints one topic. `--guide <topic>/<section>` prints one section of it,
  where the section name is its heading in lower case with words joined by hyphens.
  An unknown topic or section is a usage error (exit code `1`) that lists the valid topics and
  names the search option.
- `--guide-search <word>` lists at most ten topics, sections and flags that mention the word,
  best match first, each with a kind, a name and a summary. With no match it says how to list the topics.
- With `--json`, the topic list is `{ "pages": [{ "page", "title", "summary", "sections" }] }`,
  a topic is `{ "page", "title", "summary", "text" }`, and a search is
  `{ "items": [{ "kind", "name", "summary" }], "truncated" }`.

Topics are the agent guide, the pages of the documentation that matter to a command line
user (continuous integration, the task model, name correction), and the field list of every JSON
document. The pages are the same text as the documentation site and are versioned with the program.

## JSON Output

The `--json` flag switches the read-only inspection commands and the execution of tasks from
human-oriented text to a single machine-readable JSON document on standard output. It is intended for tooling and
automation that need to parse Nadle's introspection output reliably.

When `--json` is set:

- The selected command prints exactly one JSON document on standard output and nothing else:
  no banner, no progress footer, no colors, and no trailing run summary.
- The live progress footer is forced off regardless of its own default.

On an execution (running tasks) `--json` produces the run result described in
[13-reporting.md](13-reporting.md#run-result---json); all human-oriented output of the run (task
status lines, task output, `--why` explanations) goes to the error stream instead, and exit
codes are unchanged.

`--json` applies to the commands below and to execution; any other command ignores it, with a one-line warning
on the error stream naming the commands that support it (standard output, the output of the
ignoring command and its exit code are unchanged):

| Command             | JSON document                                                                                                                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--list`            | An array of task objects, each with `name`, `label`, `group`, `description`, `dependsOn`, `inputs`, `outputs`, and `workspace`.                                                                                                                              |
| `--list-workspaces` | An array of workspace objects, each with `id`, `label`, and `parent` (the id of the nearest enclosing workspace, or null for the root).                                                                                                                      |
| `--dry-run`         | An object with the ordered execution `plan`; each entry has the task `id`, `label`, its implicit-dependency ids, and the passthrough arguments it would receive. With `--since`, also a `since` object (see Handler Chain).                                  |
| `--graph`           | An object describing the dependency graph: the requested `roots` and a `nodes` array, each node with `id`, `label`, explicit `dependencies`, and `implicitDependencies`. The `tree`/`mermaid` format choice is ignored.                                      |
| `--explain`         | An object describing one task: its `label`, whether it was `requestedDirectly`, the `pullPaths` that transitively request it, its `dependents`, its `dependencies` and `transitiveDependencies` (labels), declared `inputs`, and whether caching is enabled. |
| `--doctor`          | An object with `checks` (each with `status`, `message`, and, when it concerns a task, `task` and `suggestions`; when it concerns several tasks, `tasks`) and a `summary` of the `checks`, `warnings` and `errors` counts. The exit code is unchanged.        |

When a command fails under `--json`, its failure is also reported as the structured error
record on the error stream (see Error Handling — Structured Error Output). The record never
goes to standard output, which carries only the command's document, or nothing when the
command failed before producing one; a read command that fails prints no failure banner or
hint on standard output. This holds whatever the reporter: under `--json`, a read command's
standard output is its document alone, so neither reporter adds a summary line to it.

`--show-config` and `--config-key` already emit JSON and are unaffected by `--json`.

Each document's top-level fields are listed in the CLI reference, in the guide topic
`json-output` and in `--capabilities`. A key in a document is always declared there.

A task's `dependsOn`, `inputs`, and `outputs` reflect its declared configuration. `inputs`
and `outputs` are rendered as `<type>: <pattern>` entries (one per declared pattern).

## Handler Chain

After options are resolved, Nadle selects a handler using a **first-match-wins** chain:

| Priority | Handler            | Condition                        |
| -------- | ------------------ | -------------------------------- |
| 1        | **List**           | `--list` is `true`               |
| 2        | **ListWorkspaces** | `--list-workspaces` is `true`    |
| 3        | **CleanCache**     | `--clean-cache` is `true`        |
| 4        | **Graph**          | `--graph` is set                 |
| 5        | **Explain**        | `--explain` is set               |
| 6        | **DryRun**         | `--dry-run` is `true`            |
| 7        | **ShowConfig**     | `--show-config` is `true`        |
| 8        | **Doctor**         | `--doctor` is `true`             |
| 9        | **Capabilities**   | `--capabilities` is `true`       |
| 10       | **Watch**          | `--watch` is `true`              |
| 11       | **Execute**        | Always matches (default handler) |

Each handler is instantiated and its `canHandle()` method is checked. The first handler
that returns `true` has its `handle()` method invoked. Only one handler runs per
invocation.

The **Execute**, **DryRun** and **Graph** handlers additionally honor `--since <ref>`:
before planning, each filters the requested (expanded) task set to those affected by
files changed since the git ref, so a dry run and a graph show exactly the tasks a real
run would execute. A task is affected when a changed file lies within its workspace
directory; the dependencies of an affected task are included so its inputs are produced.
With `--since-dependents`, the workspaces that depend (directly or transitively, through
the workspace dependency graph) on a workspace with changed files are affected as well;
without it they are not. The flag has no effect without `--since`.
Files at the project root belong to the root workspace: a root change affects the root
workspace's tasks, and a root task fans out to the same-named task of every workspace
(see [03-scheduling.md](03-scheduling.md)), so it plans all of them by design. A root task
that is requested but whose workspace is unchanged does not widen the selection: only the
changed workspaces' tasks, and the dependencies they need, are planned.
When `--since` is given, **DryRun** states the base ref and, for each workspace in the
plan, why it is there: its count of changed files (a root change is labelled as such),
`dependent of` the changed workspaces it depends on, or a dependency of a selected task.
In machine-readable output this is a `since` object with the `ref`, `includeDependents`,
and a `workspaces` array (`workspace`, `reason` of `changed`, `root-change`, `dependent` or
`dependency`, plus `changedFiles` or `dependentOf` where they apply).
If no task is affected, the handler reports it and plans or runs nothing (in
machine-readable output the plan or graph is empty and no message is printed).
**Explain** does not apply `--since`: it describes relations in the full task graph. It validates
only the explained task's own dependency subgraph: a missing dependency or a cycle elsewhere
in the configuration does not fail it, while one inside that subgraph does. `--explain` given
without a task name is invalid usage: the handler reports that it needs a task name and the
process exits with code `1`, the code of every other invalid-usage failure.

### CleanCache

The **CleanCache** handler (`--clean-cache`) deletes the cache directory. With `--dry-run` it
deletes nothing: it states which directory it would delete and exits `0`. Like every dry run,
it changes no state.

### Doctor

The **Doctor** handler (`--doctor`) runs a set of read-only diagnostic checks and
prints each as a status line, then a summary. It performs no execution and mutates
nothing. Each check yields one of: **ok**, **warning**, or **error**. The process
exits non-zero if any check is an error (zero if only warnings or all ok).

The checks are:

| Check                | Warning / error condition                                                                                                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project              | Reports the detected package manager and workspace count (informational, always ok).                                                                                                                                                                  |
| Declared workspaces  | Warns when the root `package.json` declares a number of `workspaces` that differs from the resolved count.                                                                                                                                            |
| Cache directory      | Warns if the cache directory exists but is not writable.                                                                                                                                                                                              |
| Partial cacheability | Warns for each task that declares `inputs` without `outputs` or vice versa (never cached).                                                                                                                                                            |
| Stale outputs        | Warns for each cacheable task whose declared outputs are entirely missing on disk.                                                                                                                                                                    |
| Declared inputs      | Warns for a verdict-cached task with an empty `inputs` list, and for each statically declared input file that does not exist, naming the path resolved against the working directory. One finding per missing file lists every task that declares it. |
| Task graph           | Errors for each declared dependency that names no registered task, and for each dependency cycle.                                                                                                                                                     |

With `--json` the report is one JSON document instead of status lines (see JSON Output); the
exit code rules are unchanged.

The set of checks may grow over time; the contract is that Doctor is read-only and
that an error-level finding makes the exit code non-zero.

### Capabilities

The **Capabilities** handler (`--capabilities`) prints a single machine-readable JSON
document describing what this version of Nadle can do, then exits without executing
anything. It is intended for tools and agents that need to discover Nadle's surface
programmatically instead of parsing help text or loading the configuration themselves.

The document is the only output (no banner, footer, or logs) and has the shape:

- `version` — the Nadle version that produced the document.
- `flags` — the full list of recognized CLI flags, each with its `name`, `type`,
  `description`, optional `default`, optional `choices`, and `aliases`. This list is
  **derived from the same definitions that drive option parsing**, so it can never drift
  from the flags Nadle actually accepts. Internal/hidden flags are omitted.
- `tasks` — the tasks discovered from the live configuration (exactly the set `--list`
  would show), each with its identifier, name, label, workspace, and optional `group`
  and `description`.
- `schemaVersion` — the version of this document's shape, `1`; fields are only added within a version.
- `json` — one entry per JSON document of the JSON Output section (`list`, `list-workspaces`,
  `dry-run`, `graph`, `explain`, `doctor`, `run`): its `mode`, the `command` that prints it,
  its `shape` (`object` or `array`), a `description`, its top-level `fields` (each with
  `name`, `type`, `description` and, when it can be absent, `optional`) and a JSON Schema of the
  document. The fields are declared once and the guide and the CLI reference read the same declaration.
- `exitCodes` — the exit codes of Exit Codes, each with `code` and `meaning`.
- `config` — a JSON Schema describing the task configuration object accepted in a
  configuration file (the fields a task may declare, e.g. `dependsOn`, `env`,
  `workingDir`, `inputs`, `outputs`, and caching/retry controls).

Because task discovery loads the configuration, configuration errors surface here as they
would for any other handler; when the configuration loads, the handler always succeeds.

### Handler Interface

All handlers extend a base class with:

- `name` — handler display name for debug logging.
- `description` — human-readable description.
- `canHandle()` — returns `true` if this handler should run.
- `handle()` — performs the handler's action.

## Exit Codes

| Code | Meaning                                                         |
| ---- | --------------------------------------------------------------- |
| `0`  | Success (implicit — Nadle does not explicitly exit on success). |
| `1`  | Unknown error or default NadleError code.                       |
| `N`  | NadleError with a specific `errorCode`.                         |

When an error is caught during execution:

- If the error is a NadleError, exit with its `errorCode`.
- Otherwise, exit with code `1`.

In a machine-readable error mode (see Error Handling — Structured Error Output),
the same failure also emits a one-line structured error record to the error stream
before exiting.

## Interactive Task Selection

When no tasks are specified on the command line and stdin is a TTY, Nadle enters an
interactive mode where the user can select tasks from a list. This state is tracked
internally and affects footer rendering.
