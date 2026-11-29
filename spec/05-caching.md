# 05 — Caching

Nadle caches task outputs to avoid redundant work. Caching is based on input
fingerprinting and output snapshots.

## Precondition

A task is cacheable in one of two modes:

- **Artifact caching** — **both** `inputs` and `outputs` are declared. The task's
  produced files are snapshotted and can be restored.
- **Verdict caching** — `inputs` are declared, no `outputs` are declared, and
  `cacheVerdict` is set. Nothing is snapshotted; only the fact that the task
  **succeeded** for the given inputs is recorded and replayed.

If neither precondition holds, the task is always executed. In particular, declaring
`inputs` alone without `cacheVerdict` is never cached.

### The Verdict Caching Contract

Verdict caching exists for tasks whose entire result is the success/failure outcome —
linters, formatters in check mode, type-checkers, test suites that write no reports.
Setting `cacheVerdict` is an assertion by the task author that:

1. The task produces **no** file the rest of the build depends on. Any file it does
   produce is incidental (logs, console diagnostics) and never consumed by a
   downstream task.
2. Re-running the task with unchanged `inputs` would produce the same success outcome.

Declaring `cacheVerdict` on a task that does produce consumed artifacts is a
configuration error that the implementation cannot detect: a replayed verdict skips
execution, so those artifacts would never be produced. Such a task must declare
`outputs` and use artifact caching instead.

`cacheVerdict` is ignored when `outputs` are declared — artifact caching already covers
that case and is strictly stronger.

### Verdict Caching Is Success-Only

A verdict is recorded only after the task **succeeds**. A task that fails is never
written to the cache and therefore always re-runs, so its diagnostics are emitted on
every invocation until the underlying problem is fixed.

### Observable Effect of a Verdict Hit

On a verdict cache hit the task body does not run, so any console output it would have
produced — a linter's summary line, a type-checker's file count — is not reproduced. The
task reports as up-to-date. This is the same trade already made by artifact caching and
is the intended behavior: the hit means nothing the task reads has changed.

## Validation Outcomes

Cache validation produces exactly one of five results:

| Result               | Condition                                                                                                                                           | Action                                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `not-cacheable`      | Task meets neither caching precondition.                                                                                                            | Execute the task.                               |
| `cache-disabled`     | The `--no-cache` flag is set.                                                                                                                       | Execute the task.                               |
| `up-to-date`         | Cache key matches the latest run AND output fingerprints are unchanged on disk. Under verdict caching, the cache key alone matching the latest run. | Skip execution entirely.                        |
| `restore-from-cache` | Cache key found in run history, but outputs need restoration.                                                                                       | Copy cached outputs to project, skip execution. |
| `cache-miss`         | No cache entry exists for the current cache key.                                                                                                    | Execute the task, then save outputs.            |

## Validation Flow

1. Check if the task meets a caching precondition (`inputs` with `outputs`, or `inputs`
   with `cacheVerdict`). If not, return `not-cacheable`.
2. Check if caching is enabled (`cache` flag). If not, return `cache-disabled`.
3. Compute input fingerprints from config files and declared input patterns.
4. Compute cache key from `{taskId, inputsFingerprints, env, options, dependencyFingerprints}`.
5. Check if a cache entry exists for this key.
6. If no cache entry exists, return `cache-miss` with reasons.
7. Read the latest run metadata.
8. Compute current output fingerprints.
9. If the latest run's cache key matches AND output fingerprints match, return `up-to-date`.
10. Otherwise, return `restore-from-cache`. A declared output file that no longer exists on disk
    has no fingerprint, so it counts as a mismatch here rather than as an error.

Under verdict caching, steps 8-10 are replaced by: return `up-to-date` if the latest run's
cache key matches, and `cache-miss` otherwise. `restore-from-cache` never occurs for a
verdict-cached task, because there is nothing to restore — a cache entry for a key that is
not the latest run is indistinguishable from no entry, so the task re-runs.

## Input Fingerprinting

Each input file is hashed with SHA-256 to produce a hex-encoded fingerprint. The
result is a map from absolute file path to fingerprint string.

### Implicit Inputs

Config files are always included as implicit inputs:

- The root workspace config file (always present).
- The current workspace config file (if it exists and differs from the root).

This ensures cache invalidation when configuration changes.

### Declared Inputs

File declarations are resolved via glob against the working directory. Directory
declarations are expanded to include all nested files recursively.

A pattern with a leading `!` is an exclusion: it removes the paths it matches from the
result of every other pattern in the same declaration, including the nested files of a
directory declaration. A declaration made only of exclusions matches nothing. Exclusions
apply identically to input and output declarations, so excluded files appear in no
fingerprint and never appear in a cache miss explanation. Nothing is excluded by default;
in particular a directory declaration includes any `node_modules` below it unless a
pattern excludes it.

A declared file (or output file) that does not exist is not an error, consistent with
directories and globs that match nothing. It enters the fingerprint with the fixed value
`absent` in place of a hash, so the file appearing, or a declared output disappearing,
changes the fingerprint. Tasks whose declarations are never evaluated against the working
directory the author expected are surfaced by Doctor, not by a failure.

### Hashing Concurrency

Files are hashed with a bounded number of concurrent reads, so fingerprinting a very large
set of files never exhausts the operating system's open-file limit.

## Cache Key Computation

The cache key is computed by hashing an object containing:

| Field                    | Description                                                     |
| ------------------------ | --------------------------------------------------------------- |
| `taskId`                 | The task identifier string.                                     |
| `inputsFingerprints`     | Map of file path to SHA-256 hash.                               |
| `env`                    | The task's environment variables (if any).                      |
| `options`                | The resolved task options (if the task uses `optionsResolver`). |
| `dependencyFingerprints` | Map of dependency task ID to output fingerprint (if any).       |

The hash is SHA-256 with unordered object and array comparison, producing a 64-character
hex string.

### Dependency Fingerprints

A verdict-cached task contributes the fingerprint of its empty output set to downstream
tasks, which is a constant. It therefore never invalidates a downstream task's cache key —
correctly, since it produces nothing a downstream task could consume.

When a task depends on other tasks (via `dependsOn`), the cache key includes the
output fingerprints of its direct dependencies. This ensures that a downstream task
is re-executed whenever an upstream task produces different outputs, even if the
downstream task's own inputs have not changed.

After a task completes, its output fingerprint is stored by the task pool. When
dispatching a downstream task, the pool collects fingerprints from all direct
dependencies and passes them as `dependencyFingerprints` in the worker parameters.

The fingerprint a task contributes is that of the outputs it leaves on disk: after a
restore-from-cache it is the fingerprint of the restored entry, not of the previously latest run.

Only direct dependencies contribute, and only tasks that snapshot outputs. Consequences:

- A dependency's change reaches a transitive dependent only through the intermediate task's own
  outputs: if the intermediate task reruns and produces identical outputs, the transitive dependent
  stays up-to-date.
- A task that is not cacheable contributes nothing, so it never invalidates its dependents.
- Only tasks joined by an edge (explicit `dependsOn`, or the implicit workspace edge between
  same-named tasks of a declared dependency) contribute. No edge, no contribution.
- The outputs of a dependency that a task reads without an edge, or through a different task name,
  are not part of its key unless declared as inputs.

## Up-to-date vs Restore-from-cache

|                              | Up-to-date                | Restore-from-cache                              |
| ---------------------------- | ------------------------- | ----------------------------------------------- |
| Cache key matches latest run | Yes                       | Not necessarily (may match a non-latest run)    |
| Output files exist on disk   | Yes, with correct content | May be missing or modified                      |
| Action                       | Skip entirely             | Copy cached outputs back, update latest pointer |

## Cache Miss Reasons

When a cache miss occurs, reasons are computed by comparing the previous run's input
fingerprints with the current ones:

| Reason              | Condition                                                       |
| ------------------- | --------------------------------------------------------------- |
| `no-previous-cache` | No previous run metadata exists at all.                         |
| `input-changed`     | A file exists in both old and new, but its fingerprint differs. |
| `input-removed`     | A file existed in the old fingerprints but not in the new.      |
| `input-added`       | A file exists in the new fingerprints but not in the old.       |
| `key-changed`       | No input file differs, yet the cache key does (see below).      |

Multiple reasons may be reported for a single cache miss.

`key-changed` is reported only when no other reason applies: the key also covers the outputs
of the task's direct dependencies, its options, environment and passthrough arguments. The
explanation names the dependencies whose outputs are part of the key, so a task that reruns
only because a dependency ran is never explained with an empty reason list. The up-to-date and
restored explanations name the same dependencies, and a not-cacheable explanation states that
its dependents' keys ignore it.

## Storage Layout

Cache data is stored under the cache directory (default: `node_modules/.cache/nadle/`):

```
{cacheDir}/
  tasks/
    {encodedTaskId}/
      metadata.json                     # Latest run pointer
      runs/
        {cacheKey}/                     # 64-char hex hash
          metadata.json                 # Run metadata
          outputs/                      # Snapshot of output files
            {relative-paths}...
```

### Task ID Encoding

Task identifiers containing colons are encoded by replacing colons with underscores
for filesystem compatibility. For example, `packages:foo:build` becomes
`packages_foo_build`.

### Metadata Structures

**Task metadata** (`tasks/{id}/metadata.json`):

| Field    | Description                       |
| -------- | --------------------------------- |
| `latest` | Cache key of the most recent run. |

**Run metadata** (`tasks/{id}/runs/{key}/metadata.json`):

| Field                | Description                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| `version`            | Schema version (currently `1`).                                                                           |
| `taskId`             | Task identifier string.                                                                                   |
| `cacheKey`           | Cache key for this run.                                                                                   |
| `timestamp`          | ISO 8601 timestamp of when the run was cached.                                                            |
| `inputsFingerprints` | Map of file path to SHA-256 hash.                                                                         |
| `outputsFingerprint` | SHA-256 hash of all output fingerprints combined. Under verdict caching, the hash of an empty output set. |

## Output Snapshot

### Saving

After a successful execution on cache miss:

1. Compute fingerprints for all output files.
2. For each output file, copy it from the project to the cache's `outputs/` directory,
   preserving relative paths.
3. Write run metadata.
4. Update the task's latest pointer.

### Restoring

On restore-from-cache:

1. Read all files from the cached `outputs/` directory.
2. Copy each file back to its original location in the project, creating directories
   as needed.
3. Update the task's latest pointer to the restored cache key.

## Cache Update Flow

After validation, the cache is updated based on the result:

| Result               | Update Action                                                                                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `not-cacheable`      | No action.                                                                                                                                                                                                      |
| `up-to-date`         | No action.                                                                                                                                                                                                      |
| `restore-from-cache` | Update latest run pointer.                                                                                                                                                                                      |
| `cache-miss`         | Save outputs, write run metadata, update latest pointer, evict old entries. Under verdict caching only the metadata is written — there are no outputs to save — and this happens only after the task succeeded. |
| `cache-disabled`     | No action.                                                                                                                                                                                                      |

## Cache Eviction

Each task has a maximum number of cache entries (`maxCacheEntries`, default: 5).
After a cache-miss save, entries beyond this limit are evicted:

1. List all run directories for the task.
2. If the count is within the limit, do nothing.
3. Sort runs by timestamp (newest first).
4. Delete the oldest runs that exceed the limit, never deleting the current latest.

The `maxCacheEntries` can be set globally via `configure()` or per-task in the task
configuration. The per-task value takes precedence over the global value.

## Corruption Recovery

Cache metadata files are written atomically (write to `.tmp`, then rename) to
minimize corruption risk. If corruption does occur:

- **Corrupted JSON** (SyntaxError during parse): Treated as missing cache. The task
  re-executes and overwrites the corrupted entry.
- **Failed cache restore** (missing or partial output files): Falls back to
  re-executing the task, then saves fresh outputs.

No explicit cleanup of corrupted entries is performed. The eviction mechanism
naturally prunes old entries over time.

## File I/O Concurrency

Cache save and restore operations use a concurrency limiter (default: 64 concurrent
file operations) to prevent "too many open files" errors when tasks have large output sets.
