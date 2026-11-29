# 04 — Execution

Tasks are executed in isolated worker threads managed by a thread pool.

## Worker Pool

The pool is configured with:

| Setting                    | Default                    | Description                           |
| -------------------------- | -------------------------- | ------------------------------------- |
| `minThreads`               | `availableParallelism - 1` | Minimum number of worker threads.     |
| `maxThreads`               | `availableParallelism - 1` | Maximum number of worker threads.     |
| `concurrentTasksPerWorker` | `1`                        | Always one task per worker at a time. |

Worker count values are clamped to `[1, availableParallelism]`. Percentage strings
(e.g., `"50%"`) are multiplied by `availableParallelism` and rounded.

### Pool Sizing

Starting a worker is costly: each one loads the engine and the configuration again. The
pool therefore never holds more workers than the run can use. Both limits are capped at
the number of tasks scheduled for the run, and the configured values still apply
whenever more tasks are scheduled than workers are allowed.

A run that schedules a single task still executes it in one worker thread.

## Worker Parameters

Each task dispatch sends these parameters to the worker:

| Parameter | Description                                                         |
| --------- | ------------------------------------------------------------------- |
| `taskId`  | The task identifier string.                                         |
| `port`    | A MessagePort for sending messages back to the pool.                |
| `env`     | The original process environment at dispatch time.                  |
| `options` | The fully resolved Nadle options (with `footer` forced to `false`). |

## Message Protocol

Workers communicate back to the pool via MessagePort. There are exactly four message
types:

| Type           | Fields     | Meaning                                                                                                                        |
| -------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `"start"`      | `threadId` | The task function is about to execute. Sent after the `onlyIf` check passes and cache validation determines the task must run. |
| `"up-to-date"` | `threadId` | Cache validation determined outputs are current. No execution needed.                                                          |
| `"from-cache"` | `threadId` | Outputs were restored from cache. No execution needed.                                                                         |
| `"skipped"`    | `threadId` | The `onlyIf` predicate resolved falsey. No execution needed.                                                                   |

### Completion Detection

There is **no explicit "done" message**. Completion is inferred:

- **Success**: the worker's promise resolves. The pool then checks the message type
  received to determine the outcome (execute, up-to-date, from-cache, or skipped).
- **Failure**: the worker's promise rejects with an error.

## Worker Execution Flow

1. Initialize Nadle in the worker thread on the first task dispatch using a lightweight
   path: the worker receives the fully resolved options (including the project structure)
   from the main thread, loads config files to populate task function closures and the
   task registry, but skips project resolution, option merging, and task input resolution.
   The instance is cached at module scope and reused for subsequent dispatches within
   the same thread, so config files are loaded at most once per worker thread lifetime.
2. Look up the task by ID in the registry.
3. Resolve the task's configuration and options.
4. Resolve the working directory (relative to project root).
5. Evaluate the task's `onlyIf` predicate, if declared. If it resolves falsey, send
   `"skipped"` and return without validating the cache or executing the task.
6. Run cache validation (see [05-caching.md](05-caching.md)).
7. Based on validation result:
   - **not-cacheable** or **cache-disabled**: send `"start"`, apply env, execute, restore env.
   - **up-to-date**: send `"up-to-date"`, return.
   - **restore-from-cache**: restore outputs, update cache pointer, send `"from-cache"`.
   - **cache-miss**: log reasons, send `"start"`, apply env, execute, restore env,
     save outputs and metadata.

## Timeouts and Retries

A task may declare a `timeout` (milliseconds) and/or a `retries` count (see
[02-task-configuration.md](02-task-configuration.md)). They apply only to the
execution of the task function — never to cache restore, which is not retried or
timed.

- **Attempt** — one invocation of the task function. A task runs up to
  `1 + retries` attempts (default `retries` is `0`, i.e. a single attempt).
- **Timeout** — if `timeout` is set, each attempt is bounded. An attempt that
  does not settle within `timeout` milliseconds fails with a timeout error. The
  task function is not forcibly interrupted (its asynchronous work may continue);
  the attempt is treated as failed for scheduling and retry purposes.
- **Retry** — when an attempt fails (including by timeout), the task is retried
  until it succeeds or the attempts are exhausted. The final failure (the last
  attempt's error) is the task's error. A succeeding attempt makes the task
  succeed regardless of earlier failures.
- Environment injection is applied and restored around the attempts, not around
  each individual attempt.

`timeout` must be a positive integer and `retries` a non-negative integer;
otherwise a configuration error is raised.

## Environment Injection

Before executing the task function:

1. The original process environment is merged with the task's `env` field.
2. After execution, injected keys are removed and original values restored.

Non-string env values are converted to strings before application.

## Local Executables

Builtin tasks that start an external process put the `node_modules/.bin` directory of the
task's working directory, and of each of its ancestor directories, in front of the process's
`PATH`. This covers the workspace and the project root. A locally installed tool therefore
resolves the same way whether Nadle was started by a package manager, by its own executable
or by another tool. On platforms where the variable name is case-insensitive, the existing
spelling of the variable is reused.

## Cancellation

If a task fails while other tasks are still running, those tasks are **not** interrupted.
The pool waits for every dispatched task to settle, then destroys the worker threads, then
surfaces the failure. Each in-flight task therefore reports its own verdict — a task that
was about to fail is recorded as Failed with its own diagnostics, not as Canceled.

Fail-fast is unaffected: a failing task never queries the scheduler for its dependents, so
tasks that had not started are never dispatched. They remain Scheduled and are reported as
not run.

Cancellation remains the outcome when a running task's worker is torn down by something
other than a sibling's failure:

1. The pool is destroyed while a task is still Running — for example the process is
   interrupted (SIGINT), or a watch session is shut down.
2. A worker thread dies for its own reasons (a crash, or an out-of-memory kill).

In those cases the terminated worker throws a "Terminating worker thread" error. The pool
detects this error, checks whether the task's status is Running, and if so marks the task
Canceled (not Failed).

## Interruption and Child Processes

A task that runs an external command (the exec-based built-in tasks) starts it as a child
process. When Nadle receives an interrupt (SIGINT) or a termination request (SIGTERM) while
tasks are executing:

1. Every child process started by a running task is sent the same signal. Where the platform
   has process groups, each child is started as the leader of its own group and the signal
   goes to the whole group, so the processes the child itself started are reached too. On a
   platform without signals or process groups, the child's process tree is force-ended.
2. Nadle waits for those processes to end for a bounded time (5 seconds). Processes still
   alive after that are killed.
3. Nadle then ends by the same signal, so the exit status is the conventional one for it
   (128 plus the signal number as shells report it). A second signal during the wait ends
   Nadle at once.

A child process never outlives the Nadle process that started it: when Nadle exits for any
other reason while a child is still running, the child is killed.

## Cleanup

The pool is **always** destroyed in a `finally` block after execution, whether it
succeeds or fails. This ensures all worker threads are terminated.

## Task Chaining

After a task completes successfully, the pool queries the scheduler for newly ready
tasks (those whose indegree has reached zero). Each ready task is dispatched to the
pool, enabling concurrent execution of independent tasks.
