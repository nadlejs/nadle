# 07 — Workspace Model

A **workspace** is a directory within the project that can register its own tasks.

## Workspace Fields

| Field            | Description                                                            |
| ---------------- | ---------------------------------------------------------------------- |
| `id`             | Unique identifier derived from the relative path.                      |
| `label`          | Human-readable display label (defaults to the ID).                     |
| `relativePath`   | Path relative to the project root.                                     |
| `absolutePath`   | Absolute filesystem path.                                              |
| `dependencies`   | List of workspace IDs this workspace depends on (from `package.json`). |
| `packageJson`    | Parsed `package.json` contents.                                        |
| `configFilePath` | Path to this workspace's config file, or null if none exists.          |

## Identity

Workspace IDs are derived from the relative path by replacing path separators with
colons:

| Relative Path     | Workspace ID      |
| ----------------- | ----------------- |
| `packages/foo`    | `packages:foo`    |
| `shared/api`      | `shared:api`      |
| `apps/web/client` | `apps:web:client` |
| `.` (root)        | `root`            |

The root workspace always has the ID `"root"` and the relative path `"."`.

Backslashes (Windows paths) are normalized to forward slashes before conversion.

## Config Files

Each workspace may have its own `nadle.config.{js,mjs,ts,mts}` file:

- The root workspace's config file is **required**.
- Child workspace config files are **optional**.
- Workspace config files are loaded after the root config file.
- Config files register tasks scoped to their workspace.

## Workspace Dependencies

Workspace dependencies are populated from the `package.json` dependency fields:

- `dependencies`
- `devDependencies`

`peerDependencies` and `optionalDependencies` are intentionally excluded: they
rarely imply a build-ordering relationship and including them risks spurious
edges (or cycles) in the task graph.

If a dependency references another workspace in the project (e.g., via
`workspace:*` protocol), it is recorded as a workspace dependency.

When `implicitDependencies` is enabled (the default), these workspace
dependencies are used to automatically create task dependency edges between
workspaces. See [03-scheduling.md](03-scheduling.md) for details on implicit
dependency resolution and root task aggregation. The edges are per task name and a
task can opt out of them with its `implicitDependencies` field.

## Aliases

Aliases provide human-readable labels for workspaces. They are configured via the
`configure()` function in the root config file:

- **Object map**: `{ "shared/api": "api" }` — maps workspace paths to labels.
- **Function**: `(workspacePath) => label | undefined` — returns a label or undefined.

### Alias Rules

- Aliases affect **display labels only** — not task identifiers or resolution logic.
- An alias must not be empty for non-root workspaces.
- An alias must not duplicate another workspace's label.
- An alias must not duplicate another workspace's ID.
- When the alias is an object map, every key must match a known workspace path — the
  root path (`.`) or a sub-workspace's relative path. A key matching no workspace is an
  error (this catch does not apply to the function form, which is only ever called with
  known workspace paths).
- The root workspace label defaults to empty string (so its tasks display without
  a prefix).

## Task Scoping

- Tasks are scoped to the workspace whose config file registered them.
- The same task name may exist in different workspaces.
- When resolving a task reference without a workspace prefix, Nadle looks in the
  current workspace first.
- If the task is not found in the current workspace, Nadle falls back to the root
  workspace.

### Root Fan-Out Without a Root Task

When a task name is requested from the root workspace, the root workspace does not
register a task of that exact name, and at least one other workspace does, the request
resolves to the same-named task of **each** workspace that registers it, as if each had
been requested by its qualified identifier. No root task is created, so no root-last
aggregation edge exists; inter-workspace ordering from
[03-scheduling.md](03-scheduling.md) still applies between those tasks.

- Only an exact name qualifies; a near-miss name still takes the suggestion error path.
- A root workspace that registers the name keeps the behavior described in
  [03-scheduling.md](03-scheduling.md) (workspace task expansion and aggregation).
- Requests from a non-root workspace, or qualified with a workspace, never fan out.
- If no workspace registers the name, the usual "task not found" error is raised.
