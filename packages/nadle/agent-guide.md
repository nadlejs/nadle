# Nadle for coding agents

This project runs its tasks with [Nadle](https://nadle.dev). Use the commands below instead of
guessing. Run them from the project root with your package manager's runner (`npx nadle ...`,
`pnpm nadle ...`, `yarn nadle ...` or `bunx nadle ...`).

## Read this guide offline

```bash
nadle --guide                  # this guide, then the list of topics (no project, no network)
nadle --guide ci               # one topic; add --json for { page, title, summary, text }
nadle --guide agent/exit-codes # one section of a topic
nadle --guide-search cache     # topics, sections and flags that mention a word
nadle --guide json-output      # the fields of every --json document
```

## Find tasks

```bash
nadle --list                 # tasks by group, human text
nadle --list --json          # same, as JSON: name, group, description, dependsOn, inputs, outputs
nadle --list-workspaces      # workspaces in a monorepo
nadle --capabilities         # JSON: every CLI flag, the tasks and the task config schema
```

## Run tasks

```bash
nadle build test --reporter agent   # plain output: no color, banner or footer
nadle build --strict-names          # exact names only
nadle build --why --reporter agent  # also say why each task hit or missed the cache
nadle test -- -u                    # arguments after -- go to the task's own command
```

The agent reporter prints the task's own output, then one line per task (`DONE <task> <time>`
or `FAILED <task> <time>`), and one last line: `SUCCESS in <time>` or `FAILED in <time>`.
A failed task adds a `REPRO` line with the command to rerun it and a one-line JSON error record.

By default Nadle corrects an abbreviated or mistyped task name (`tst` runs `test`). With
`--strict-names` that fails with a "Did you mean" suggestion instead. Use it in scripts.

## Read without running

```bash
nadle build --dry-run --json   # the ordered plan of tasks that would run
nadle build --graph            # dependency graph (tree or mermaid)
nadle --explain build --json   # why a task runs, what depends on it, its inputs
nadle --doctor                 # check project, config and cache health
```

`nadle --capabilities` also lists the fields and a JSON Schema of each `--json` document under `json`. `--json` works with `--list`, `--list-workspaces`, `--dry-run`, `--graph` and `--explain`.

## Exit codes

| Code | Meaning                                         |
| ---- | ----------------------------------------------- |
| 0    | Success                                         |
| 1    | A task failed, or an unknown CLI option         |
| 2    | Configuration error (config missing or invalid) |
| 3    | A requested task or workspace was not found     |
| 4    | The task graph has a cycle                      |

## More

Full documentation for agents: https://nadle.dev/llms.txt
