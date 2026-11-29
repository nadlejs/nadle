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

## Addressing a Workspace

A workspace qualifier in a task reference (`<workspace>:<task>`, also given to `--exclude`)
is resolved against the workspaces in this order; the first step that finds a workspace
decides:

1. **Id or label.** An exact workspace ID or alias.
2. **Package name.** The `name` in the workspace's `package.json` (for example `b`
   or `@scope/b`). The root workspace is not addressable by package name.
3. **Path suffix.** A trailing run of colon-separated segments of the ID, on a segment
   boundary: `b` and `ui:b` both match `packages:ui:b`, but `i:b` does not. The root
   workspace is not addressable by suffix.
4. **Autocorrect or suggestion.** See [09-cli.md](09-cli.md#task-name-resolution).

Steps 2 and 3 are lookups, not corrections: they apply in strict mode and the run still
reports what the input resolved to. If a step matches more than one workspace, the
reference is an error that lists the candidate IDs and asks for the full ID. It uses the
same exit code as a workspace that is not found (3), and it does not fall through to the
next step.

### Workspace Wildcard

A workspace qualifier containing `*` selects every non-root workspace whose ID, label or
package name matches the pattern (`*` matches any run of characters, colons included), for
example `*:build` or `packages:*:build`. The task name after it is an exact name or a glob,
as in [09-cli.md](09-cli.md#glob-task-selection). A matched workspace that has no matching
task is skipped; the reference is an error (exit code 3) only if no workspace matches or
no matched workspace has a matching task. Other glob characters are not interpreted in the
workspace qualifier. The root workspace is never matched, so a wildcard does not interact
with root task aggregation: a root task still fans out to child workspaces only through
its own name (see [03-scheduling.md](03-scheduling.md)).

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
