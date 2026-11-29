---
description: Run Nadle in continuous integration. A GitHub Actions workflow with task-cache restore, the CLI flags that matter in CI, and the exit codes.
keywords: [nadle, CI, continuous integration, GitHub Actions, cache, exit codes, reporter]
---

# Using Nadle in CI

This page shows a GitHub Actions workflow that installs dependencies, restores the Nadle task cache and runs
`nadle check`, then lists the flags and exit codes that matter when a machine runs your build.

## GitHub Actions

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-node@v6
        with:
          node-version: 24
          cache: npm

      - run: npm ci

      - name: Restore the Nadle task cache
        uses: actions/cache@v6
        with:
          path: node_modules/.cache/nadle
          key: nadle-cache-${{ runner.os }}-${{ github.sha }}
          restore-keys: |
            nadle-cache-${{ runner.os }}-

      - run: npx nadle check --reporter agent
```

Notes on the workflow:

- Nadle needs Node.js 22 or later, so any `node-version` from 22 up works.
- `npx nadle` is used because a local install does not put `nadle` on the `PATH`. With pnpm or yarn use
  `pnpm nadle` or `yarn nadle`.
- The action versions are the majors that Nadle's own workflow pins. Pin them to whatever your
  organization requires.
- `restore-keys` starts each run from the newest cache of the same operating system, and the unique key
  saves the updated cache afterwards.

## The cache directory

Nadle stores task results in `node_modules/.cache/nadle` of the project root by default. A task that
declares neither `inputs` nor `outputs` leaves nothing in the directory.
Cache this directory between runs, as in the workflow above. Pass `--cache-dir <path>` to store it elsewhere and cache that path instead.

On a restored cache a task whose inputs did not change is reported as `UP-TO-DATE` and skipped. Use
`--no-cache` for a run that must execute every task and store nothing.

## Remote cache

Nadle has no remote cache: nothing uploads task results to a shared server. A CI run reuses
results only through the cache directory, restored as in the workflow above.

A restored cache hits only when the checkout path is the same as in the run that saved it. The
cache key includes the absolute path of every input file, so a job that checks out to a different
directory reports a miss with every file listed as added and removed. Keep the workspace path
fixed across jobs.

## Affected-only runs

`--since <ref>` is the counterpart of `turbo run --affected` and `nx affected`. It keeps the tasks
you name whose workspace directory contains a file changed since the ref (`git diff --name-only <ref>`,
so uncommitted changes count) and the dependencies those tasks need. A dependent workspace is not
added because its dependency changed, so name every task you want considered.

The ref must exist in the checkout. A missing ref exits `2` with the `git diff` error, and a
directory that is not a git repository exits `2` as well. On a pull request, fetch history and
compare against the merge base, so commits that landed on the base branch later do not count:

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0

- run: npx nadle build test --since "$(git merge-base origin/${{ github.base_ref }} HEAD)"
```

A change outside every workspace directory, such as a root lockfile, selects no workspace task.
Run the full set when those files change. See [`--since`](../config-reference.md#--since).

## Flags for CI

| Flag                | What it does in CI                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--reporter agent`  | Plain output without colors, banner or spinners: one stable line per task.                                                                        |
| `--no-cache`        | Runs every task and stores no results.                                                                                                            |
| `--continue`        | Keeps running tasks whose dependencies succeeded after a task fails, and reports all failures.                                                    |
| `--max-workers <n>` | Caps worker threads; the default is the CPU count minus one.                                                                                      |
| `--since <ref>`     | Runs only the requested tasks whose workspace changed since the git ref. CI checkouts must contain the ref, for example by fetching full history. |

The live footer is already off in CI: it defaults to enabled only outside CI and on a terminal.

Two behaviours to know before you script around Nadle:

- A mistyped task name is autocorrected and still runs. With `nadle chekc` Nadle resolves it to `check`,
  prints `Resolved tasks:` followed by `chekc → root:check` and exits `0`. Spell task names exactly in CI.
- Running `nadle` with no task exits `0` after printing `No tasks were specified.` and no `RUN SUCCESSFUL`
  summary. A script that passes an empty variable as the task name therefore still exits `0` without
  running anything; check the output or the variable before calling Nadle.

## Exit codes

| Code | Meaning                                                                                  |
| ---- | ---------------------------------------------------------------------------------------- |
| `0`  | Every requested task succeeded.                                                          |
| `1`  | A task failed, or an unexpected error occurred.                                          |
| `2`  | Invalid configuration: config file missing or unloadable, invalid task names or options. |
| `3`  | A requested task or workspace was not found.                                             |
| `4`  | The task graph contains a dependency cycle.                                              |

## Other CI systems

The steps are the same on any CI system:

1. Check out the repository and install Node.js 22 or later.
2. Install dependencies.
3. Restore `node_modules/.cache/nadle` from your CI cache.
4. Run `npx nadle <tasks> --reporter agent`.
5. Save `node_modules/.cache/nadle` back to the cache.

The `--reporter agent` output of a cached run looks like this:

```text
UP-TO-DATE build
DONE check 0ms
SUCCESS in 6s (done 1 up-to-date 1)
```
