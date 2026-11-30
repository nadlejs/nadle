# 13 — Reporting

Nadle provides real-time execution feedback through a footer renderer and an optional
end-of-run summary.

## Reporters

The output style is selected by the `reporter` option (`--reporter`):

| Reporter  | Audience          | Behavior                                                                                       |
| --------- | ----------------- | ---------------------------------------------------------------------------------------------- |
| `default` | Humans (default)  | Welcome banner, colored task status messages, optional live footer, optional summary table.    |
| `agent`   | AI agents/scripts | Compact, plain (no color/banner/footer/spinner): one stable line per task plus a summary line. |

The reporter name space is open: in addition to the two built-ins, a plugin may contribute
a named reporter (a listener factory), selected by the same `--reporter <name>` option.
Exactly one reporter is active per run (a plugin reporter replaces the default). A plugin
reporter may not shadow a built-in name, and an unknown reporter name is a configuration
error listing the available reporters. See [14-plugins.md](14-plugins.md) for how
reporters are contributed.

The remaining sections of this document describe the `default` reporter. The `agent`
reporter is specified below.

### Agent Reporter

Selected with `--reporter=agent`. Emits one plain line per task outcome and a single
summary line. No colors, welcome banner, footer, STARTED lines, or profiling table.

Plainness extends to relayed task output. Unless a color preference is already expressed
(`FORCE_COLOR` or `NO_COLOR` set in the process environment or the task's environment), tasks
run with `NO_COLOR=1`, so subprocesses started by exec-based built-in tasks do not color their
output. An explicit color preference is honored.

| Event           | Output                      |
| --------------- | --------------------------- |
| Task finished   | `DONE {label} {duration}`   |
| Task up-to-date | `UP-TO-DATE {label}`        |
| Task from cache | `FROM-CACHE {label}`        |
| Task skipped    | `SKIPPED {label}`           |
| Task failed     | `FAILED {label} {duration}` |
| Task canceled   | `CANCELED {label}`          |

Summary line:

```
SUCCESS in {duration} (done {N}[ up-to-date {N}][ cached {N}][ skipped {N}])
FAILED in {duration} (done {N}[ up-to-date {N}][ cached {N}][ skipped {N}] failed {N}[ canceled {N}][ blocked {N}][ not-started {N}])
```

`skipped` counts tasks skipped by `onlyIf` (see [02-task-configuration.md](02-task-configuration.md)).
`canceled` counts tasks that started and were then torn down without reporting a verdict (see
[04-execution.md](04-execution.md)). `blocked` counts tasks that did not run because a task in
their transitive dependency closure failed; `not-started` counts tasks that were independent of
every failure and never ran. The latter two are defined in
[03-scheduling.md](03-scheduling.md). Optional counts are only shown if greater than zero.

`failed`, `canceled`, `blocked` and `not-started` appear only on the failed-run line. A
successful run has no failure, so nothing is blocked or canceled, and every scheduled task
reached a terminal status.

With `--stacktrace`, the full error stack is printed after a failed run. The process
exit code is unchanged from the default reporter.

A read command under `--json` (see [09-cli.md](09-cli.md)) owns standard output for its one
document: the `agent` reporter writes no summary line there, on success or failure.

## Task Output Prefix (`--output`)

Tasks that run in parallel write to one shared output stream, so their lines interleave and
a line alone does not say which task wrote it. The `--output` option selects how the lines a
task writes through its logger (info, log, warn, error levels) are shown:

| Value      | Behavior                                                                         |
| ---------- | -------------------------------------------------------------------------------- |
| `raw`      | The default. Lines are shown exactly as the task wrote them.                     |
| `prefixed` | Every line of a task's output starts with `[{task label}] `, as in `[build] ok`. |

With `prefixed`, a message that spans several lines is prefixed line by line, and an empty
line is shown as the bare `[{task label}]`. Debug output, Nadle's own status messages
(started, done, failed) and text a task writes to the process streams directly, bypassing its
logger, are not prefixed. The option only changes how lines are shown; it does not change
which tasks run, their order, the exit code or caching. The option is given on the command
line only. Any other value is a usage error.

## Footer

The footer is a live-updating display at the bottom of the terminal showing execution
progress.

### Content

The footer displays:

- **Tasks line**: `{pending} pending | {running} running | {done} done ({total} scheduled)`
- **Duration line**: elapsed time since execution started.
- **Worker lines**: one line per active worker thread, showing the task name or `IDLE`.

### Update Frequency

The execution tracker updates the duration every **100ms** via an interval timer.
The footer re-renders on each task event (start, finish, fail, cancel, up-to-date,
from-cache, skipped, scheduled).

### Rendering

The footer renderer uses ANSI cursor control to update the footer in place:

- Standard output and stderr are intercepted.
- The footer is rendered below the buffered output.
- On each update, the previous footer is erased and redrawn.

### When Disabled

The footer is disabled in these conditions:

| Condition      | Reason                                                      |
| -------------- | ----------------------------------------------------------- |
| CI environment | Detected via `std-env` library's `isCI` flag.               |
| Non-TTY stdout | When `process.stdout.isTTY` is falsy (piped output, etc.).  |
| Worker threads | Footer is always disabled inside workers (`footer: false`). |
| `--no-footer`  | Explicit CLI flag.                                          |

The non-TTY condition holds even when the footer is enabled explicitly (by the configuration
file or `--footer`): repainted frames are never written to a captured stream.

When disabled, a default renderer is used that does not perform any cursor manipulation.

## Color

Task status lines, the banner and explanation lines are colored only when stdout is a
terminal, a CI environment is detected, or when `FORCE_COLOR` is set to anything other than `0` or `false` (an explicit
request is honored on a pipe). `NO_COLOR` and `TERM=dumb` turn color off for a terminal or CI log; the
terminal-capability variables alone (such as `TERM` or `COLORTERM`) never turn color on for
a captured stream. The `agent` reporter and `--json` never color, whatever the environment,
including the `--why` explanation lines.

## Task Status Messages

During execution, each task event produces a status message:

| Event           | Output                             |
| --------------- | ---------------------------------- |
| Task started    | `> Task {label} STARTED`           |
| Task finished   | `✓ Task {label} DONE {duration}`   |
| Task up-to-date | `- Task {label} UP-TO-DATE`        |
| Task from cache | `↩ Task {label} FROM-CACHE`        |
| Task skipped    | `- Task {label} SKIPPED`           |
| Task failed     | `✗ Task {label} FAILED {duration}` |
| Task canceled   | `✗ Task {label} CANCELED`          |

A failed task's status line is followed by the first line of its failure message,
whether or not `--stacktrace` is set. The stack and the rest of the message stay behind
`--stacktrace`. The message is the one the run's error carries, so a plain error thrown by a
task reads `Task {label} failed: {message}`.

### Empty (Lifecycle-Only) Tasks

Tasks registered with no function body (lifecycle-only tasks) only produce the DONE
message. The STARTED message is suppressed because these tasks perform no work — they
exist solely as dependency aggregation points. This matches the single-message pattern
used by UP-TO-DATE and FROM-CACHE tasks.

## Execution Result

### Successful Run

On successful completion (a run that had no task to run prints a "nothing to run" message
instead, see [09-cli.md](09-cli.md)):

```
RUN SUCCESSFUL in {duration}
{N} tasks executed[, {N} tasks up-to-date][, {N} tasks restored from cache][, {N} tasks skipped]
```

Up-to-date, from-cache, and skipped counts are only shown if greater than zero.

Inspection commands that execute nothing (list, list-workspaces, graph, explain, dry run,
doctor) print their result only: no "RUN SUCCESSFUL" line and no task counts follow it.

### Failed Run

On failure:

```
RUN FAILED in {duration} ({N} tasks executed[, {N} tasks skipped], {N} tasks failed[, {N} tasks canceled][, {N} tasks blocked][, {N} tasks not started])
```

The failed count is the number of tasks that failed; **all** of them are reported, not only
the first (see [12-error-handling.md](12-error-handling.md)). The canceled count is the
number of tasks that started and were then torn down without reporting a verdict (see
[04-execution.md](04-execution.md)). The tasks that were scheduled and never ran are reported
as two separate counts, defined in [03-scheduling.md](03-scheduling.md):

| Count       | Meaning                                                                 |
| ----------- | ----------------------------------------------------------------------- |
| blocked     | Did not run because a task in its transitive dependency closure failed. |
| not started | Independent of every failure; would have run under `--continue`.        |

The skipped, canceled, blocked, and not-started counts are each only shown if greater than
zero. The two never-ran counts replace a single conflated count that described every
unexecuted task as downstream of the failure, which misreported independent tasks. Under
`--continue` the not-started count is zero whenever the run ended because no task could be
admitted any more, so a non-zero not-started count in a default run is exactly the signal
that `--continue` would have produced more verdicts in the same run.

When no task was scheduled (the run failed while resolving tasks or building the graph), the
parenthesized counts are omitted.

If `--stacktrace` is not set, a hint is shown:

```
For more details, re-run the command with the --stacktrace option...
```

## Summary (`--summary`)

When `--summary` is passed, an end-of-run profiling table is printed showing each
finished task with its execution duration. This is rendered after the success message
and before the final status line.

Only tasks with status Finished are included in the summary (not up-to-date or
from-cache tasks).

## Run Result (`--json`)

With `--json` on an execution, Nadle writes exactly one JSON document to standard output
after the run ends, whether it succeeded or failed. Everything else the run prints (status
lines, task output, `--why` explanations, the failure hint) goes to the error stream, so
standard output parses as a whole. The process exit code is unchanged by `--json`.

| Field        | Description                                                                           |
| ------------ | ------------------------------------------------------------------------------------- |
| `version`    | Schema version of the document; `1`.                                                  |
| `success`    | True when the run succeeded.                                                          |
| `exitCode`   | The process exit code of the run.                                                     |
| `durationMs` | Wall-clock duration of the run in milliseconds.                                       |
| `totals`     | Count of scheduled tasks per `status` (below) plus `scheduled`; zero counts included. |
| `tasks`      | One entry per scheduled task, in scheduling order.                                    |
| `summary`    | Present only with `--summary` on a successful run: `criticalPath` and `hotspots`.     |

Each `tasks` entry has:

| Field        | Description                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `id`         | The task identifier.                                                                                 |
| `label`      | The task label.                                                                                      |
| `status`     | `executed`, `up-to-date`, `from-cache`, `skipped`, `failed`, `canceled`, `blocked` or `not-started`. |
| `durationMs` | Execution time in milliseconds for a task that executed or failed; null for any other status.        |
| `cache`      | The cache verdict, or null when none was computed (skipped, or never started). See below.            |
| `error`      | Present only for a failed task: an object with the failure `message`.                                |

`cache` is `{ verdict, reasons }`. `verdict` is the cache validation outcome, the same
data `--why` explains: `not-cacheable`, `cache-disabled`, `up-to-date`, `restore-from-cache` or
`cache-miss`. `reasons` lists the human-readable causes of a `cache-miss` and is empty for
every other verdict. `blocked` and `not-started` have the meaning defined in
[03-scheduling.md](03-scheduling.md). `summary.criticalPath` is `{ path, durationMs }` (or null)
and `summary.hotspots` lists `{ label, durationMs, suggestion }`, the same data as the text summary.

A failure that happens before the execution starts (an invalid option, an unknown task or a
configuration error) produces no document: the message and the structured error record (see
[12-error-handling.md](12-error-handling.md#structured-error-output)) are on the error stream and
the exit code identifies the failure.

## Welcome Banner

At execution start (unless `--show-config` is active), Nadle prints:

```
▶ Welcome to Nadle v{version}!
Using Nadle from {path}
Loaded configuration from {configFile}[ and {N} other(s) files]
```

## Task Resolution Display

If any task names were auto-corrected during resolution (e.g., fuzzy matching), the
corrected mappings are displayed:

```
Resolved tasks:
    {original}  → {corrected}
```

## Untrusted Text

Text the implementation did not author reaches the output of every mode: task labels,
descriptions, group names, workspace names and paths from manifests, strings derived from configuration,
arguments echoed back in errors, and the messages of errors thrown by task code. Such text
MUST be neutralized before it is shown in any human-readable output (lists, explanations,
graphs, dry runs, doctor findings, reporters and error messages):

- Terminal escape sequences (CSI, OSC and other control sequences) are removed.
- Remaining control characters (including carriage return and the C1 range), bidirectional
  overrides and isolates, and zero-width or otherwise invisible characters are shown as a
  visible escape of the form `\u{XXXX}` (hexadecimal code point, upper case).
- Newline and tab are kept in fields that are multi-line by nature (error messages, stack
  traces) and escaped in single-line fields.
- The implementation's own styling is applied after neutralization, so it is preserved.

Machine-readable output keeps values as data: strings are serialized with JSON escapes only.
Bidirectional and invisible characters are additionally written as `\uXXXX` escapes in the
serialized text, so the decoded value is unchanged. The structured error record's message has
terminal escape sequences removed.

Output produced by the user's own task commands passes through unchanged.
