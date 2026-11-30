# Spec Changelog

All notable changes to the Nadle specification are documented in this file.

Versioning follows [Semantic Versioning](https://semver.org/):

- **MAJOR**: Backward-incompatible behavioral change, removed concept, or redefined contract
- **MINOR**: New concept, new section, or materially expanded rules
- **PATCH**: Clarifications, corrections, wording improvements

## 4.22.2 — 2026-11-30

- 09-cli, 13-reporting: under `--json` a read command's standard output is its document alone under either reporter; the agent reporter writes no summary line there.
- 09-cli: Doctor reports a missing declared input file once, listing every task that declares it; the JSON check gains a `tasks` array.

## 4.22.1 — 2026-11-30

- 13-reporting: Untrusted Text covers task group names.

## 4.22.0 — 2026-11-30

- 09-cli: add the `--guide` and `--guide-search` flags (offline guide, topics, search); help leads with examples and ends with the exit codes; `--capabilities` adds `schemaVersion`, `json` (fields and schema of each `--json` document and of the error record) and `exitCodes`.

## 4.21.0 — 2026-11-30

- 12-error-handling: the structured error record gains `status`, `code`, `hint` and `context`; adds the Error codes, Hint and Context sections; command-line parse failures emit the record under machine output.

## 4.20.0 — 2026-11-30

- 13-reporting: add Untrusted Text. Foreign text is neutralized in human output (escape sequences stripped; control, bidirectional and invisible characters shown as `\u{XXXX}`); JSON keeps values as data with JSON escapes, and bidirectional and invisible characters are written as `\uXXXX`.

## 4.19.0 — 2026-11-30

- 09-cli, 12-error-handling: `--clean-cache` honors `--dry-run` (reports the cache directory, deletes nothing). The `completion` command rejects unknown flags with exit 1. `--explain` without a task name exits 1.

## 4.18.0 — 2026-11-29

- 09-cli, 12-error-handling: Structured error record: also emitted under `--json`; message is free
  of terminal styling; adds optional `file`, `line`, `suggestions`; `task` also names the task
  declaring a missing dependency. Unknown tasks and dependencies list available tasks when no name
  is close. `--explain` validates only the explained task's subgraph and its JSON adds
  `dependencies` and `transitiveDependencies`. `--doctor` validates the task graph (missing
  dependencies, cycles) and supports `--json`.

## 4.17.0 — 2026-11-29

- 09-cli: `--since-dependents` also selects workspaces that depend, transitively, on a workspace
  with changed files. Root changes and root-task fan-out are specified, and the dry run states the
  base ref and the reason per workspace (human and `--json` `since` object).

## 4.16.1 — 2026-11-29

- 05-caching: After restore-from-cache a task contributes the fingerprint of the restored entry to
  dependents. Documented that only direct, output-declaring tasks joined by an edge contribute to
  dependency fingerprints. `--why` explanations name the contributing dependencies.

## 4.16.0 — 2026-11-29

- 05-caching: a declared input file that does not exist is tolerated and fingerprinted as absent,
  matching directories and globs that match nothing.
- 09-cli: the Doctor "Declared inputs" check warns on an empty verdict-cached `inputs` list and on a
  missing static input file, naming the path resolved against the working directory.

## 4.15.0 — 2026-11-29

- 13-reporting: New Color section: output is colored only for a terminal, a detected CI
  environment, or an explicit `FORCE_COLOR` (not `0`/`false`); `NO_COLOR`/`TERM=dumb` disable it
  on a terminal or CI log; the `agent` reporter and `--json` never color, including `--why` lines.
  The footer is never written to a non-TTY stdout, even when enabled by configuration or `--footer`.
- 05-caching: new `key-changed` cache miss reason, reported when no input file differs, naming the
  direct dependencies whose outputs are part of the key.

## 4.14.1 — 2026-11-29

- 09-cli: `--help` ends with one line pointing programs and agents at the machine-readable
  options and the agent-facing documentation.

## 4.14.0 — 2026-11-29

- 09-cli, 13-reporting: `--json` on an execution writes one run-result JSON document to stdout
  (per-task status, duration, cache verdict and reasons, error; totals; exit code) and moves human
  output to stderr. It previously warned and was ignored.

## 4.13.1 — 2026-11-29

### Changed

- 05-caching: A declared output file that is missing from disk counts as an output fingerprint
  mismatch, which leads to a restore from the cache, not as an error.

## 4.13.0 — 2026-11-29

### Added

- 09-cli, 13-reporting: New output mode option with the values raw (default) and prefixed. With
  prefixed, every line a task writes through its logger starts with the task label.
- 09-cli: Completion is specified for flags, for the values of options with a fixed set, and for
  the help of the completion command; every candidate for the shell that splits on colons has
  its colons escaped.

### Changed

- 09-cli, 13-reporting: Inspection commands (list, graph, explain, dry run, doctor) print no run
  summary. Asking for structured output on a command that does not support it prints a warning on
  the error stream. Defaults that depend on the environment are described in words.

## 4.12.0 — 2026-11-29

### Added

- 04-execution: New "Interruption and Child Processes" section. When the run is interrupted or
  terminated, the processes started by the built-in tasks are signalled as a group, the runner
  waits a bounded time, ends what is left, and then ends by the received signal. No child process
  outlives the runner.

### Changed

- 12-error-handling: Notes that an interruption is not reported as an error of the run.

## 4.11.1 — 2026-11-29

### Added

- 04-execution: New "Pool Sizing" note. The limits of the worker pool are capped at the number of
  scheduled tasks; a run with a single task still runs it in one worker.

## 4.11.0 — 2026-11-29

### Changed

- 03-scheduling: An excluded task is no longer added to the run when a root task expands to the
  same-named tasks of the workspaces.
- 09-cli: The dry run and the graph output apply the changed-since filter, so they show the task
  set a real run would execute. The explanation output describes relations in the whole graph and
  stays unfiltered.

## 4.10.0 — 2026-11-29

### Added

- 07-workspace: New "Addressing a Workspace" section. The workspace part of a task reference also
  resolves by package name and by a unique path suffix, after id and alias and before
  autocorrection. An ambiguous suffix is an error that lists the candidates, with the not-found
  exit code. A `*` in the workspace part selects the non-root workspaces that have the task.
- 09-cli, 12-error-handling: Package-name and suffix lookups are exact, so they also apply under
  strict names; the ambiguity error is listed.

## 4.9.0 — 2026-11-29

### Added

- 05-caching: An input or output declaration accepts a leading `!` pattern as an exclusion. It
  applies to the other patterns of the same declaration, for files and directories. Excluded
  files are not part of the fingerprint and never appear in a cache-miss explanation.
- 05-caching: New "Hashing Concurrency" section. Fingerprint hashing reads a bounded number of
  files at a time, so a very large declaration cannot exhaust file descriptors.

## 4.8.1 — 2026-11-29

### Changed

- 12-error-handling: When an invalid task name contains a colon, the message explains that the
  colon separates the workspace from the task name and suggests the dash form.

## 4.8.0 — 2026-11-29

### Added

- 04-execution: New "Local Executables" section. The built-in tasks that start a process put the
  local executable directories of the working directory and of its ancestors on the search path,
  so a locally installed tool is found however the run was started.
- 06-project-discovery: The workspace list declared in the root manifest is read when no lock file
  exists yet. One more package manager is detected by its lock files.
- 09-cli: The doctor report warns when the declared and the resolved workspace counts differ.

### Changed

- 08-configuration-loading: States that a configuration file must use module syntax.
- 12-error-handling: A failure raised before options are resolved prints its message instead of
  ending the run silently.

## 4.7.0 — 2026-11-29

### Added

- 02-task-configuration, 03-scheduling, 07-workspace: A task can set `implicitDependencies: false`
  to drop the workspace-derived edges into it, so independent same-named tasks such as tests or
  linters no longer wait for the same task in the workspaces they depend on. The root-aggregation
  edge and explicit dependencies are unaffected.

### Changed

- 09-cli: Removed the mention of a command-line flag for implicit dependencies; the option was
  never accepted on the command line and is set in configuration only.

## 4.6.0 — 2026-11-29

### Added

- 07-workspace: A task name requested from the root workspace that the root does not
  register, but other workspaces do, now resolves to the same-named task of every such
  workspace instead of failing. Why: it matches what a recursive package-manager run does and
  removes the need for an empty root task whose only purpose was to fan out.

### Changed

- 12-error-handling: The same-named-task suggestion no longer applies to a root run; that
  case fans out. It stays for non-root runs, typos and qualified names.

## 4.5.0 — 2026-11-29

### Added

- 09-cli: New "Usage Errors" section. A malformed command line (unknown flag, invalid value,
  missing value) prints one diagnostic line with a "Did you mean" suggestion when a known flag is
  close and a pointer to the help option, instead of the full help text with the error last. The
  exit code is unchanged (`1`).
- 12-error-handling: Known Error Types lists the unknown/invalid flag diagnostic.
- 09-cli: A run with no task to run (none given, or all removed by `--exclude`) no longer ends
  with the "RUN SUCCESSFUL" summary; it prints one message naming the cause, with a hint when
  `--exclude` swallowed following names. The exit code is unchanged (`0`).
- 13-reporting: Notes that such a run prints no success summary.
- 09-cli: New "Task Name Resolution" section describing the two resolution modes, and a
  `--strict-names` flag (default off). With it, a mistyped or abbreviated task or workspace
  name fails with exit code 3 and a "Did you mean" suggestion instead of silently running the
  corrected task. Default behavior is unchanged.

## 4.4.1 — 2026-11-29

### Changed

- 12-error-handling: Unresolved-task errors are printed once, name the task that declared an
  unregistered dependency and the workspace searched, and suggest same-named tasks of other
  workspaces before fuzzy matches. A failure line for a run that never scheduled a task
  omits the zero counts.

## 4.4.0 — 2026-11-29

### Added

- 13-reporting: The default reporter prints the first line of a failed task's message under
  its FAILED line without `--stacktrace`. Previously the reason was visible only with the
  flag, as an internal stack. The stack stays behind `--stacktrace`.
- 11-events: `onTaskFailed` carries the failure as a second parameter.

## 4.3.2 — 2026-11-28

### Changed

- README: The user-facing documentation site is described without naming the tool that
  generates it, keeping the spec free of implementation details.

## 4.3.1 — 2026-11-28

### Changed

- 03-scheduling: Clarified that a canceled task no longer counts as running when deciding
  whether a main task is complete in sequential mode. Without this a canceled task could be
  read as in flight forever and stall the walk to the next main task. It is still not a
  failure and still never admits its dependents.

## 4.3.0 — 2026-11-28

### Added

- 12-error-handling: The structured error record gains an optional `failed` field, present
  only when more than one task failed (typically under `--continue`). It lists every failed
  task with its repro command. The record's other fields still describe the first failure, so
  single-failure output is unchanged. Previously the record named only the first failed task,
  so a reader of the last line fixed one failure and missed the rest.

## 4.2.1 — 2026-09-30

### Changed

- 03-scheduling: Tightened the sequential-mode completion rule for a main task. It said the
  main task is complete once no task in its tree can be admitted any more; read literally
  that advances early whenever every task in the tree happens to be running, since nothing
  is admissible at that instant even though each pending completion may still admit its
  dependents. Completion now also requires that no task in the tree is still running.

## 4.2.0 — 2026-09-30

### Added

- 03-scheduling, 09-cli: New `--continue` option. After a task fails, the scheduler keeps
  admitting every task whose dependencies all succeeded, instead of stopping the run. A task
  with a failure in its transitive dependency closure is still never admitted. The run still
  fails with a non-zero exit code, and all failures are reported. Without it, a single
  failure dropped tasks that had no dependency relationship to it, so a gate of independent
  checks needed one re-run per fix.
- 03-scheduling: New "Failure Handling" section. The default fail-fast behavior was
  previously unspecified; it is now documented as the baseline, together with the two
  terminal non-execution states. A scheduled task that never ran is **blocked** if and only
  if at least one task in its transitive dependency closure failed, and **not started**
  otherwise. Neither is the `Canceled` status, which describes a task that was running when
  it was terminated.
- 12-error-handling: New "Multiple Failures" section. All failures of a run are reported,
  not only the first; the first observed failure determines the error category, message and
  exit code, and exactly one structured error record is still emitted per run.
- 02-task-configuration: New "Unknown Fields" section. A task configuration field that is
  not a recognized field MUST produce a warning naming the task and the field, and MUST NOT
  fail the run. Previously unrecognized fields were silently accepted, so a misspelled
  `dependsOn` dropped the dependency without a diagnostic and the run passed in an
  unconstrained order.
- 02-task-configuration: New `onlyIf` field — a predicate evaluated at execution time that
  skips a task's body when it resolves falsey. Evaluated after configuration, options, and
  working directory resolution but before cache validation, so it may observe state produced
  by dependencies and a skipped task performs no cache work. Skipping affects only the task
  itself: dependencies have already run and dependents still run.
- 01-task: New `Skipped` terminal status, entered directly from Scheduled alongside UpToDate
  and FromCache.
- 04-execution: New `"skipped"` worker message type.
- 11-events, 14-plugins: New `onTaskSkipped` event, mapped to the `afterTask` plugin hook.
  `beforeTask` does not fire for skipped tasks, matching its existing cache-hit behavior.
- 05-caching, 02-task-configuration: Verdict caching. A task that declares `inputs` but no
  `outputs` may set `cacheVerdict` to have its **success** outcome cached against those
  inputs and replayed while they are unchanged. This covers linters, formatters in check
  mode and type-checkers, whose entire result is the exit code and which were previously
  impossible to cache. Only success is recorded, so a failing task always re-runs and
  re-emits its diagnostics. `cacheVerdict` is an explicit opt-in because it asserts a
  contract the implementation cannot verify: that the task produces no artifact any
  downstream task consumes.

### Changed

- 13-reporting: The failed-run summary counts tasks that never ran as two separate counts,
  **blocked** and **not started**, in both the default and the agent reporter, and the word
  "skipped" is reserved for `onlyIf`. A single count conflating the two described every
  unexecuted task as downstream of the failure, which was wrong for tasks independent of it,
  and the two states read differently to someone deciding whether a re-run is needed: a
  non-zero not-started count is exactly the signal that `--continue` would have produced more
  verdicts in the same run. **Breaking for consumers parsing the agent reporter summary
  line**: the `not-run` token is removed and replaced by `blocked` and `not-started`.
- 02-task-configuration: The `onlyIf` predicate receives the same argument shape as the task
  body, the run context and the resolved task options, so it may decide based on options.

### Fixed

- 13-reporting, 10-builtin-tasks: The `agent` reporter's plain-output guarantee now covers
  relayed task output. Tasks run with `NO_COLOR=1` under this reporter unless a color
  preference (`FORCE_COLOR` or `NO_COLOR`) is already set, so a failing task's captured tool
  output no longer carries escape sequences.
- 04-execution: A failing task no longer interrupts the tasks running alongside it. Every
  dispatched task is allowed to settle before the worker threads are torn down, so each one
  reports its own verdict. Previously the first failure tore the pool down immediately and
  its still-running siblings were recorded as Canceled, discarding their real outcomes — a
  run with several genuine failures surfaced only one or two of them. Fail-fast is unchanged:
  tasks that had not started are still never dispatched.
- 13-reporting: Canceled tasks are now counted in the failed-run summary of both reporters,
  separately from the not-run count. Previously they were absent from every count, so the
  summary did not add up to the number of scheduled tasks.
- 10-builtin-tasks: Exec-based built-in tasks no longer override a `FORCE_COLOR` or `NO_COLOR`
  value present in the task's environment. Color is forced (`FORCE_COLOR=1`) only when neither
  is set, so a task can opt out of forced color by configuring its own environment.

### Changed

- 08-configuration-loading, 12-error-handling: A config file that cannot be loaded (for
  example because one of its imports cannot be resolved) now fails with a configuration error
  (exit code `2`) whose message names the file and the cause. Previously such failures exited
  `1` with no output. A config file may live outside the project root.

## 4.1.1 — 2026-06-21

### Changed

- 06-project: Workspace discovery now ignores a workspace pattern that matches the project
  root directory (e.g. a pattern of `.`). Previously such a match produced a degenerate
  empty-path workspace duplicating the root, which then failed label validation with a
  confusing error. The root is already represented by the root workspace, so the match is
  dropped and the project resolves cleanly.

## 4.1.0 — 2026-06-20

### Added

- 07-workspace: When the workspace alias is given as an object map, every key must match a
  known workspace path (the root path `.` or a sub-workspace's relative path). A key that
  matches no workspace is now an error, catching typo'd alias keys that were previously
  ignored silently. The function form is unaffected — it is only ever invoked with known
  workspace paths.

## 4.0.0 — 2026-06-14

### Changed

- 01-task / 02-task-configuration / 10-builtin-tasks / 14-plugins: **Breaking.** Task
  configuration is now provided as part of the registration itself — alongside the task
  body and options — rather than as a separate, later configuration step. The notion of a
  standalone "configuration builder" with a dedicated configuration method is removed; a
  task's name, optional body, optional options, and configuration are all associated in a
  single registration. Configuration may instead be supplied **lazily**, deferring its
  resolution until first needed (resolved at most once and memoized, as before).

## 3.15.0 — 2026-06-14

### Changed

- 09-cli: Shell completion now annotates task candidates with their description in
  shells that can render a `value:description` pairing, matching the context shown by
  `--list`. Tasks without a description and shells that cannot display descriptions
  still complete to the bare task name.

## 3.14.0 — 2026-06-14

### Added

- 12-error-handling / 09-cli: Structured error output. In a machine-readable error
  mode (active when the agent reporter is selected, and extensible to a future
  explicit machine-output flag), a failure emits a single one-line structured error
  record (`errorCode`, `errorType`, `message`, and `task` for task-execution errors)
  to the error stream. The default human error path is unchanged.

## 3.13.0 — 2026-06-14

### Added

- 09-cli: `--json` flag. Switches the read-only inspection commands (`--list`,
  `--list-workspaces`, `--dry-run`, `--graph`, `--explain`) to emit a single
  machine-readable JSON document on standard output — no banner, footer, colors,
  or run summary, and the live footer is forced off. `--list --json` reports each
  task's `name`, `label`, `group`, `description`, `dependsOn`, `inputs`, `outputs`,
  and `workspace`. `--show-config`/`--config-key` already emit JSON and are
  unaffected.

## 3.12.0 — 2026-06-14

### Added

- 09-cli: `--capabilities` handler. Emits a single machine-readable JSON document
  describing this version's CLI flags (derived from the same definitions that drive
  option parsing, so it cannot drift), the tasks discovered from the live configuration,
  and a JSON Schema for the task configuration object. The document is the only output;
  the handler performs no execution and mutates nothing.

## 3.11.0 — 2026-06-14

### Added

- 09-cli: `--doctor` handler. Runs read-only diagnostics (project summary, cache
  directory writability, partial-cacheability smells, stale/missing outputs) and
  prints per-check ok/warning/error lines plus a summary. Exits non-zero only on
  an error-level finding; performs no execution and mutates nothing.

## 3.10.0 — 2026-06-14

### Added

- 09-cli: Shell completion. A `completion` command prints a bash/zsh/fish
  completion script; once installed, TAB completes option flags and the live
  task names discovered from the configuration. The completion command and
  callback emit no other output.

## 3.9.0 — 2026-06-14

### Added

- 02-task-configuration / 04-execution: Task `timeout` (milliseconds, positive
  integer) and `retries` (non-negative integer, default 0). A task runs up to
  `1 + retries` attempts; each attempt is bounded by `timeout` and an over-time
  attempt fails (eligible for retry). Both apply only to the task function, not
  to cache restore. Invalid values raise a configuration error.

## 3.8.0 — 2026-06-14

### Added

- 14-plugins: New dedicated section specifying the plugin authoring contract —
  the plugin model (`name`/`enforce`/`hooks`/`tasks`/`reporters`), `use()`
  application and deduplication semantics, `definePlugin`, the four lifecycle
  hooks with their context shapes, contributed task types, and custom reporters.
  Previously plugin behavior was only mentioned incidentally in 11-events and
  13-reporting.

### Changed

- 09-cli: Added the `--reporter` flag to the General Options table.

### Fixed

- 02-task-configuration: Removed the false claim that `dependsOn` falls back to
  the root workspace when a task is not found in the target workspace. There is
  no implicit fallback; a missing task is an error (use `"root:taskName"` to
  depend on a root task).
- 07-workspace: Workspace dependencies are derived only from `dependencies` and
  `devDependencies`; `peerDependencies`/`optionalDependencies` are excluded.
  Previously all four were listed.
- 09-cli: Corrected the `--cache-dir` default to
  `<projectDir>/node_modules/.cache/nadle` (was `<projectDir>/.nadle`).
- 12-error-handling: Removed two error rows (empty/duplicate workspace label)
  that are not raised by the implementation, and the stale "Task not found (with
  suggestions) … with fallback" row.

## 3.7.0 — 2026-06-13

### Added

- 11-events / 13-reporting: Plugin system. A plugin (applied with `use(plugin, options?)`
  in config) contributes task types, lifecycle hooks (`beforeAll`/`afterAll`/`beforeTask`/
  `afterTask`, dispatched main-thread from the existing events; `beforeAll` may abort,
  teardown errors downgrade to warnings; `beforeTask` is skipped for cache hits), and
  custom reporters (selected by `--reporter <name>`, opening the previously-closed reporter
  name space). Hook order follows an optional `enforce: "pre" | "post"`.

## 3.6.0 — 2026-06-13

### Added

- 02-task-configuration: A callback-form `.config()` is now resolved lazily and
  memoized — evaluated at most once per task per invocation, only when the
  configuration is first needed (configuration avoidance, #647). Callbacks must be
  pure with respect to that single evaluation.

## 3.5.0 — 2026-06-13

### Changed

- 09-cli: `--summary` now prints profiling insights — in addition to the slow-task
  duration table, it shows the **critical path** (longest cumulative-duration
  dependency chain) and **cache-miss hotspots** (executed tasks ranked by duration,
  each with a suggestion: declare inputs/outputs to enable caching, or an input
  changed). Folded into `--summary` rather than a separate flag.

## 3.4.0 — 2026-06-13

### Added

- 09-cli: `--since <ref>` for affected-only execution. The Execute handler filters
  the requested (expanded) task set to those whose workspace directory contains a file
  changed since the git ref (via `git diff --name-only <ref>`), pulling in the
  dependencies an affected task needs. Reports and runs nothing when no task is
  affected. Cross-workspace dependent propagation is out of scope for this version.

## 3.3.0 — 2026-06-13

### Added

- 09-cli: Document the introspection flags and their handlers, which had been
  implemented but not yet specified — `--watch` (re-run on input change), `--graph`
  (`tree`/`mermaid` dependency graph), `--explain` (static single-task explanation:
  why it runs, dependents, inputs), and `--why` (per-task cache-outcome explanation).
  Handler-chain table updated to the actual order: Graph and Explain run before
  DryRun/ShowConfig; Watch runs before the default Execute handler.

## 3.2.0 — 2026-06-11

### Added

- 10-builtin-tasks: DownloadTask — HTTP(S) download into a directory with optional
  SHA-256 verification; matching existing files skip the download, mismatches fail
  the task and remove the file.

## 3.1.0 — 2026-06-11

### Added

- 10-builtin-tasks: ZipTask — creates a zip archive from file selections, with an
  optional entry-name `prefix`; duplicate entry names fail the task.
- 10-builtin-tasks: UnzipTask — extracts an archive into a directory, with optional
  `include` entry filtering; path-traversal entries fail the task.

## 3.0.0 — 2026-06-11

### Changed (BREAKING)

- 10-builtin-tasks: Argument Normalization — all exec-based tasks now share one
  semantic for a string `args` value: split into arguments on spaces, with
  backslash-escaped spaces preserved (previously only ExecTask split;
  NodeTask/NpmTask/NpxTask/PnpmTask/PnpxTask treated the whole string as a single
  argument). Array values are unchanged.

## 2.1.0 — 2026-06-11

### Added

- 10-builtin-tasks: MoveTask — CopyTask semantics plus source removal (rename
  syscall with copy-then-delete fallback; skipped files keep their source).
- 10-builtin-tasks: SyncTask — mirrors sources into the destination, deleting
  extraneous files (except `preserve` matches) and pruning empty directories.

## 2.0.0 — 2026-06-11

### Changed (BREAKING)

- 10-builtin-tasks: CopyTask redesign — the `to` option is removed; `into` is the
  required destination and is always a directory (the previous file-or-directory
  destination guessing is gone). `from` accepts multiple sources (paths or selectors).

### Added

- 10-builtin-tasks: File Selections — a shared source vocabulary for file-operation
  tasks (path string or `{ dir, include?, exclude? }` selector).
- 10-builtin-tasks: CopyTask options — `flatten`, `rename` (by base name), `overwrite`
  (`replace`/`skip`/`error`), and `strict`; destination-collision detection.

## 1.13.0 — 2026-06-10

### Added

- 09-cli: Argument passthrough — CLI args after the first bare `--` are captured
  verbatim and delivered only to explicitly requested tasks (glob matches included);
  dependency tasks never receive them. Args are exposed on the runner context
  (`passthroughArgs`), appended by exec-based builtin tasks, included in the cache
  key of requested tasks, surfaced in dry run, and a notice is logged when more than
  one requested task receives them.
- 10-builtin-tasks: Documented which builtin tasks consume passthrough arguments
  (exec-based ones append; CopyTask and DeleteTask ignore).

## 1.12.0 — 2026-06-07

### Added

- 08-configuration-loading: Runtime validation of `configure()` options — malformed
  values (wrong type, invalid enum, non-positive numbers, empty `cacheDir`,
  malformed worker counts, non-object/function `alias`) now raise a configuration
  error (exit code 2) at config-load time instead of failing later or silently.

## 1.11.0 — 2026-06-07

### Changed

- 06-project: Root detection — when there is no `nadle.root` marker and no
  recognizable monorepo, Nadle now falls back to the closest ancestor directory
  containing a `package.json` (treated as a single-package project) instead of
  failing. An error is raised only when no `package.json` exists in any ancestor.

## 1.10.0 — 2026-06-07

### Added

- 09-cli: Glob task selection — a task-name input containing glob characters
  (`*`, `?`, `[`, `]`, `{`, `}`, `!`) expands to all registered task names that
  match, in the target workspace (falling back to root) or within a
  workspace-qualified pattern. Applies to `--exclude` too. A pattern matching no
  task is an error (exit code 3).

## 1.9.0 — 2026-06-07

### Added

- 10-builtin-tasks: PnpmTask `filter` option — scopes the command to specific
  workspace package(s) by prepending `--filter <value>` flag(s) before `args`.

## 1.8.0 — 2026-06-07

### Changed

- 01-task: Typed-task registration — `optionsResolver` is now optional when the
  options type has no required fields (an empty object satisfies it), defaulting
  to `{}`. It remains mandatory when any field is required.

## 1.7.0 — 2026-06-07

### Added

- 13-reporting: Reporters — `reporter` option (`--reporter`) selects output style.
  New `agent` reporter emits compact, plain, low-noise output (one line per task
  plus a summary line) for AI agents and scripts. `default` remains the
  human-oriented reporter.
- 12-error-handling: NadleError subclass hierarchy — `ConfigurationError` (exit
  code 2), `TaskNotFoundError` (3), `CyclicDependencyError` (4), and
  `TaskExecutionError` (1, wraps the original task error as `cause`). Lets
  consumers catch specific error categories. Invariant violations remain plain
  `Error`.

## 1.6.0 — 2026-02-25

### Added

- 05-caching: Dependency fingerprints — downstream tasks automatically invalidate
  when upstream task outputs change. Cache key now includes `dependencyFingerprints`.
- 05-caching: Task options in cache key — cache key now includes resolved
  `options` from `optionsResolver`, invalidating cache when options change.
- 05-caching: Cache eviction — per-task LRU eviction with configurable
  `maxCacheEntries` (default: 5). Old entries pruned after cache-miss saves.
- 05-caching: Corruption recovery — corrupted JSON metadata treated as cache miss,
  failed cache restores fall back to re-execution.
- 05-caching: File I/O concurrency limits for cache save/restore operations.
- 05-caching: Atomic metadata writes (write-then-rename) to prevent corruption.

## 1.5.1 — 2026-02-24

### Changed

- 05-caching: Default cache directory changed from `.nadle/` to
  `node_modules/.cache/nadle/` to align with JS ecosystem conventions.

## 1.5.0 — 2026-02-22

### Added

- 03-scheduling: Added implicit workspace dependencies section — automatic task
  dependency edges based on workspace `package.json` relationships, including
  resolution rules, deduplication, and opt-out via `implicitDependencies: false`.
- 03-scheduling: Added root task aggregation — root workspace tasks automatically
  depend on all expanded child workspace tasks when `implicitDependencies` is enabled.
- 07-workspace: Updated workspace dependencies to reference implicit dependency
  resolution behavior.
- 08-configuration-loading: Added `implicitDependencies` option to `configure()`
  and built-in defaults (default: `true`).

## 1.4.1 — 2026-02-22

### Changed

- 09-cli, 13-reporting: Footer default is now `!isCI && isTTY` instead of `!isCI`.
  The footer is automatically disabled when stdout is not a TTY (piped or redirected
  output), matching the behavior of Vitest and other modern CLI tools.

## 1.4.0 — 2026-02-21

### Added

- 10-builtin-tasks: Added NodeTask for running Node.js scripts directly via
  `node <script> <args>`.

## 1.3.0 — 2026-02-21

### Added

- 10-builtin-tasks: Added NpmTask, PnpxTask, and NpxTask. NpmTask runs npm commands
  (mirroring PnpmTask). PnpxTask and NpxTask run locally-installed package binaries
  via `pnpm exec` and `npx` respectively.

## 1.2.0 — 2026-02-18

### Changed

- 04-execution: Worker threads now use a lightweight initialization path that reuses
  resolved options from the main thread and only loads config files, skipping project
  resolution, option merging, and task input resolution.

## 1.1.0 — 2026-02-18

### Changed

- 01-task: Task registration now delegates to the active Nadle instance via
  AsyncLocalStorage context instead of a global singleton registry.
- 04-execution: Worker threads cache their Nadle instance per thread lifetime,
  loading config files at most once per worker rather than on every task dispatch.
- 08-configuration-loading: Config files are loaded within an AsyncLocalStorage
  context bound to the active Nadle instance, enabling instance-scoped registration.

## 1.0.1 — 2026-02-16

### Changed

- 01-task: Note that empty (lifecycle-only) tasks suppress the STARTED reporter message
- 13-reporting: Document single-message behavior for empty tasks

## 1.0.0 — 2026-02-15

Initial release of the Nadle specification.

### Added

- 01-task: Task model, registration forms, naming rules, status lifecycle, defineTask()
- 02-task-configuration: dependsOn, env, workingDir, inputs/outputs declarations, group
- 03-scheduling: DAG construction, cycle detection, parallel/sequential modes, Kahn's algorithm
- 04-execution: Worker pool, message protocol, env injection, cancellation, cleanup
- 05-caching: Fingerprinting, cache key, validation flow, storage layout, cache miss reasons
- 06-project: Project model, root detection, package manager detection
- 07-workspace: Workspace identity, dependencies, aliases, config files, fallback resolution
- 08-configuration-loading: Config file resolution, jiti transpilation, option precedence
- 09-cli: Commands, flags, handler chain, exit codes, interactive selection
- 10-builtin-tasks: ExecTask, PnpmTask, CopyTask, DeleteTask
- 11-events: Listener interface, event lifecycle, built-in listeners
- 12-error-handling: NadleError, error propagation, known error types
- 13-reporting: Footer renderer, task status messages, execution result, summary
- README: Index, concept dependency map, glossary
