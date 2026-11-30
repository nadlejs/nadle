# 12 — Error Handling

## NadleError

NadleError is a specialized error class with a numeric exit code.

| Property    | Type   | Default        | Description                                                   |
| ----------- | ------ | -------------- | ------------------------------------------------------------- |
| `message`   | string | _(required)_   | Human-readable error message.                                 |
| `errorCode` | number | `1`            | Process exit code used when this error reaches the top level. |
| `name`      | string | `"NadleError"` | Error name for stack traces.                                  |

## NadleError Subclasses

NadleError has a hierarchy of subclasses so consumers can catch specific error
categories programmatically. Each subclass fixes a distinct `errorCode`.

| Subclass                | `errorCode` | Raised when                                                                                                                                                                                          |
| ----------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ConfigurationError`    | `2`         | Config is missing or invalid: config file not found or cannot be loaded, invalid options or task inputs, invalid task name, duplicate task name, invalid `configure()` usage, invalid worker config. |
| `TaskNotFoundError`     | `3`         | A requested task or workspace cannot be resolved.                                                                                                                                                    |
| `CyclicDependencyError` | `4`         | The task graph contains a cycle.                                                                                                                                                                     |
| `TaskExecutionError`    | `1`         | A task throws during execution. Wraps the original error as `cause`; keeps exit code `1` to preserve the baseline failure contract.                                                                  |

Invariant violations (states that should be impossible — unset working
directory, project not yet configured, exhaustiveness fallbacks) remain plain
`Error`, not NadleError subclasses.

## Unresolved Tasks

A task that cannot be found is reported once, as a task-not-found error, and names what was
asked for:

- A requested task name that exists in no searched workspace lists the closest registered
  names, or, when none is close, the registered names (a bounded number of them). When the exact name is registered in other workspaces, those fully qualified tasks
  are suggested instead of fuzzy matches among unrelated names. A request from the root
  workspace is the exception: it runs those tasks (see [07-workspace.md](07-workspace.md)).
- A dependency declaration that names an unregistered task states which task declared it,
  the dependency, the workspace searched (never blank), and the closest registered names, or the registered names when none is close.
- Each error is printed once: the resolution step raises it and the top-level handler
  reports it; no step prints it a second time.
- A run that fails before any task is scheduled omits the per-status counts from its
  failure line, since they would only read zero.

## Error Propagation

Errors flow through the system in this chain:

```
Task function throws
  -> Worker promise rejects
    -> Pool catches the error
      -> onTaskFailed event emitted
        -> Error re-thrown to handler
          -> onExecutionFailed event emitted
            -> Process exits with error code
```

### Step-by-step

1. A task function throws an error.
2. The worker's default export promise rejects.
3. The pool's `pushTask` method catches the rejection.
4. If the error is a worker termination (cancellation), `onTaskCanceled` is emitted
   and the error is swallowed.
5. Otherwise, `onTaskFailed` is emitted. A NadleError is re-thrown as-is; any
   other error is wrapped in a `TaskExecutionError` (with the original as `cause`)
   before being re-thrown.
6. The re-thrown error propagates to the `execute()` method.
7. `onExecutionFailed` is emitted with the error.
8. The process exits with the appropriate code.

## Multiple Failures

A run may produce more than one task failure. This is the normal case under `--continue`
(see [03-scheduling.md](03-scheduling.md)), and it already occurs under the default
fail-fast behavior when several tasks are in flight when the first one fails.

Rules:

- Every failure emits its own failed-task event as it happens, so every failing task's
  diagnostics reach the output at the point they are produced.
- At the end of a failed run, **all** failures are reported together, not only the first.
  The failed count in the run summary (see [13-reporting.md](13-reporting.md)) is the total
  number of failed tasks.
- The run's overall error is the **first** failure observed, in the order failures were
  observed. That error determines the error category, the message, and the exit code; the
  remaining failures do not change it.
- The single structured error record (see Structured Error Output) describes that first
  failure and, when more than one task failed, also lists every failed task. Exactly one
  record is emitted per run regardless of how many tasks failed.
- A failure is a failure regardless of how many tasks afterwards succeeded: the exit code is
  non-zero whenever at least one task failed.

## Exit Code Determination

```
if error is NadleError:
  exit with error.errorCode
else:
  exit with 1
```

An error that is not a NadleError and is raised before options are resolved (for example
an unreadable `package.json` during project resolution) has no reporter to describe it, so
its message is written to the error stream, together with the stack when stacktrace display
is on. The exit code stays `1`. A failure never exits without a message.

### Signals

An interrupt or termination signal received during execution is not a NadleError: Nadle
stops its child processes (see [04 — Execution](./04-execution.md#interruption-and-child-processes))
and then ends by the received signal, which is not changed to an error code.

## Known Error Types

| Error                       | Message Pattern                                                                                                                                                                                                                                                                                                          | When Raised                                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Cycle detected              | `"Cycle detected in task {path}. Please resolve the cycle before executing tasks."`                                                                                                                                                                                                                                      | During scheduling, before execution.                                                                                  |
| Duplicate task name         | `"Task {name} already registered in workspace {id}"`                                                                                                                                                                                                                                                                     | During task registration.                                                                                             |
| Invalid task name           | `"Invalid task name: {name}. Task names must contain only letters, numbers, and dashes; start with a letter, and not end with a dash."` When the name contains a colon, the message adds that the colon separates the workspace from the task name and, if replacing colons with dashes gives a valid name, suggests it. | During task registration.                                                                                             |
| Config file not found       | `"No nadle.config.{...} found in {path} directory or parent directories."`                                                                                                                                                                                                                                               | During config resolution.                                                                                             |
| Config file load failed     | `"Failed to load config file {path}: {cause}"`, followed by a hint to use ESM syntax when the file loads the library through CommonJS `require`                                                                                                                                                                          | While loading a config file.                                                                                          |
| Task not found              | `"Task {name} not found in {workspace} workspace."`                                                                                                                                                                                                                                                                      | During task resolution (no root fallback).                                                                            |
| Unknown or invalid CLI flag | `"Unknown option --{flag}. Did you mean --{flag}? Run nadle --help for all options."` (see [09-cli.md](09-cli.md))                                                                                                                                                                                                       | During CLI option parsing, before any handler runs; exit code `1`; the structured record has `code` `UNKNOWN_OPTION`. |
| Missing option value        | `"\`--explain\` needs a task name, e.g. \`nadle --explain build\`."`                                                                                                                                                                                                                                                     | When a read mode that needs a task name is invoked without one; exit code `1`.                                        |
| Invalid worker config       | `"Invalid value for --{min/max}-workers. Expect to be an integer or a percentage."`                                                                                                                                                                                                                                      | During CLI option parsing.                                                                                            |
| Invalid configure usage     | `"configure function can only be called from the root workspace."`                                                                                                                                                                                                                                                       | When `configure()` called from non-root workspace.                                                                    |
| Workspace not found         | `"Workspace {input} not found. Available workspaces: {list}."`                                                                                                                                                                                                                                                           | During workspace resolution.                                                                                          |
| Ambiguous workspace         | `"Workspace {input} is ambiguous: it matches {ids}. Use the full workspace id."`                                                                                                                                                                                                                                         | During task resolution; same exit code as not found.                                                                  |

## Structured Error Output

By default, a failure prints a human-readable message (and an optional repro hint).
In a machine-readable error mode — active whenever the selected reporter is the
agent reporter or `--json` is set —
a failure additionally emits a single structured error record to the error stream.

The record is a one-line, machine-parseable object with these fields:

| Field         | Type   | Presence                   | Description                                                                                    |
| ------------- | ------ | -------------------------- | ---------------------------------------------------------------------------------------------- |
| `status`      | string | always                     | The constant `"error"`, so a record is recognizable without knowing its other fields.          |
| `code`        | string | always                     | A stable UPPER_SNAKE name for the failure kind (see Error codes, below). Alias of `errorType`. |
| `errorCode`   | number | always                     | The numeric exit code for the failure (see Exit Code, above).                                  |
| `errorType`   | string | always                     | The error category name (e.g. the NadleError subclass name).                                   |
| `message`     | string | always                     | The error message without terminal styling.                                                    |
| `task`        | string | when known                 | The label of the task that failed, or that declares a dependency no registered task satisfies. |
| `file`        | string | config load errors         | The config file that failed to load.                                                           |
| `line`        | number | when the location is known | The 1-based line in `file` the error was raised at, from the error's stack.                    |
| `suggestions` | array  | unresolved tasks           | Close task names, or the registered names when none is close.                                  |
| `hint`        | string | always                     | One command line, valid on every platform, to run next to recover or learn more.               |
| `context`     | object | always                     | The failing input; may be empty (see Context, below).                                          |
| `failed`      | array  | only when 2+ tasks failed  | Every failed task, in the order failures were observed.                                        |

Each `failed` entry is an object with `task` (the failed task's label) and `repro` (the
command that re-runs that task alone, the same command printed after its failed-task line).
A run with a single failed task omits `failed`, so its record is unchanged.

### Error codes

`code` comes from a closed table, one entry per error category. A new category adds an entry.

| `code`                | Raised for                                                                 |
| --------------------- | -------------------------------------------------------------------------- |
| `UNKNOWN_OPTION`      | An unknown command-line flag.                                              |
| `VALIDATION_ERROR`    | A command-line flag whose value is invalid or missing, or a config value.  |
| `CONFIGURATION_ERROR` | Any other configuration failure (config file, task registration, plugins). |
| `NOT_FOUND`           | A requested task, dependency or workspace that cannot be resolved.         |
| `CYCLIC_DEPENDENCY`   | A cycle in the task graph.                                                 |
| `TASK_FAILED`         | A task failed during execution.                                            |
| `NADLE_ERROR`         | Any other failure raised by Nadle itself.                                  |
| `UNEXPECTED_ERROR`    | A failure that is not a NadleError.                                        |

The numeric `errorCode` is unchanged and does not depend on `code`: several codes may share one
exit code.

### Hint

`hint` is a single command line that starts with the program name, names only flags that exist,
and contains no placeholder. Unresolved task: the command listing the tasks. Cycle: the command
that validates the task graph. Failed task: the command re-running that task with stack traces.
Every other failure, including every command-line parse failure: the command printing the help.

### Context

`context` is an object naming what failed; its keys are present only when known:

| Key        | Description                                                                         |
| ---------- | ----------------------------------------------------------------------------------- |
| `field`    | The failing input as the caller spelled it: a flag with its dashes, or `task`.      |
| `observed` | The value the caller supplied. Absent when the input is missing or unknown by name. |
| `allowed`  | For a flag with a closed set of values, every allowed value.                        |
| `expected` | For a flag with a free-form value, a short description of what is accepted.         |
| `task`     | The task concerned, when the failure belongs to one.                                |
| `file`     | The config file concerned, when the failure belongs to one.                         |

An unknown flag reports the first unknown flag as `field` and as `observed`; the others are
named in `message`.

Rules:

- The record is never written to standard output, so under `--json` standard output still
  carries exactly one document or nothing.
- Exactly one structured record is emitted per failure, on the error stream,
  independent of any human-readable output already produced.
- A non-NadleError failure reports `errorCode` `1` and an `errorType` reflecting
  the generic error category.
- Fields that are not known for a failure are omitted; `task` is never present for a task
  requested on the command line that does not exist.
- A config file that fails while loading reports the line from the error's stack when the
  stack names one inside that file, in the record and appended to the message as `(line N)`.
- Command-line parse failures (unknown flag, invalid or missing flag value) happen before the
  options are resolved; machine-readable error mode is then decided from the raw arguments
  (`--json`, or `--reporter agent`), and the record is emitted exactly as for any other failure.
  The exit code and the human-readable line are unchanged.
- The default (human) error path is unchanged: when the mode is inactive, no
  structured record is emitted.

## Stacktrace Display

By default, only the error message is shown. When `--stacktrace` is passed:

- The full error stack trace is printed.
- Without `--stacktrace`, a hint is shown suggesting the user re-run with the flag.
