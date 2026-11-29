---
description: Learn how Nadle detects and manages monorepo workspaces, resolves cross-package tasks, and orchestrates builds across packages.
keywords: [nadle, monorepo, workspaces, pnpm, task orchestration]
---

# Monorepo Support

Nadle is designed for seamless monorepo management, making it easy to automate tasks across multiple packages and workspaces in a single repository.

## Monorepo Detection

Nadle automatically detects monorepo setups managed by [pnpm](https://pnpm.io/), [npm](https://docs.npmjs.com/about-npm), or [yarn](https://yarnpkg.com/).
It identifies all workspaces using your package manager's configuration files (e.g., `pnpm-workspace.yaml`, `package.json` with `workspaces`, etc.).

See [Workspace Detection Algorithm](../../concepts/workspace.md#workspace-detection-algorithm) for details on how Nadle finds and resolves workspaces.

## Workspace Concepts

Each workspace is treated as a distinct unit, with its own configuration and tasks. Learn more in [Workspace](../../concepts/workspace.md).

- Workspaces are discovered and assigned unique IDs (see [Workspace ID](../../concepts/workspace.md#identifier)).
- You can configure [aliases](../../concepts/workspace.md#labels-and-aliases) for easier referencing.
- The [root workspace](../../concepts/workspace.md#root-workspace) is always present and orchestrates tasks across the monorepo.

## Running and Resolving Tasks

Nadle provides flexible ways to run and resolve tasks:

- Reference tasks by workspace [ID](../../concepts/workspace.md#identifier), relative path, [alias](../../concepts/workspace.md#labels-and-aliases), package name (`b:build`), or a unique path suffix (`ui:build` for `packages:ui`). An ambiguous suffix fails and lists the candidates.
- Put `*` in the workspace part to select several workspaces: `*:build` runs `build` in every workspace that has it, and `packages:*:test` in every workspace under `packages`. The root workspace is never matched by a wildcard.
- Use the format `<workspace>:<task>` to run a task in a specific workspace (see [Task Identifier](../../concepts/task.md#identifier)).
- If a task is not found in the current workspace, Nadle falls back to the root workspace (see [Task Resolution](../../concepts/task.md#rules)).
- Running a task at the root that only sub-workspaces register (for example `nadle test`) runs it in each of them (see [Root Workspace](../../concepts/workspace.md#root-workspace)).

See [Executing Task](../../guides/executing-task.md) for CLI usage and orchestration details.

## Task Ordering Between Workspaces

When workspace `app` depends on workspace `lib`, `app:build` runs after `lib:build`, and the same holds
for every task name both workspaces share. Keep that for tasks that consume the other workspace's
output, such as `build`. Tasks that do not, such as `test`, `lint` and `clean`, should set
[`implicitDependencies: false`](../../guides/configuring-task.md#implicitdependencies) so they run in parallel.
The root task of the same name still runs last.

## Outputs of Other Workspaces

A workspace's build output is not an input of another workspace's task on its own. The cache key of
`app:build` covers its own declared inputs and the declared outputs of the tasks it directly depends on,
which includes the implicit `lib:build` edge above. Without that edge, or for files that no task declares
as outputs, list them in `inputs` (see [`inputs`](../../guides/configuring-task.md#inputs)), and add a
`dependsOn` so the producing task runs first.

## Config Files in Workspaces

A workspace that needs its own tasks has its own config file next to its `package.json`. A task
registered in the root config belongs to the root workspace; Nadle does not register one task for
every workspace from the root file.

A config file may be `nadle.config.mts`. Nadle finds it like the other extensions. Use it when a
package `tsconfig` includes `*.config.ts`: that pattern does not match `.mts`, so the config file and
what it imports stay out of the package's compile.

Tools that look for unused code see a config file that nothing imports. With knip, declare the
files as entry points; this also marks the `nadle` dependency as used:

```json
{
	"workspaces": {
		".": { "entry": ["nadle.config.{js,mjs,ts,mts}"] },
		"packages/*": { "entry": ["nadle.config.{js,mjs,ts,mts}"] }
	}
}
```

The [ESLint plugin](../../guides/eslint-plugin.md) scopes its rules to `nadle.config.*`, which covers `.mts`.

## Aliasing Workspaces

Define aliases in your Nadle config to simplify workspace references. See [Labels and Aliases](../../concepts/workspace.md#labels-and-aliases) for configuration examples and usage.

## Example Usage

```sh
# Run a task in all workspaces (the root nadle.config.ts may register `build` too, to add a task that runs last)
nadle build

# Run a task in a specific workspace
nadle workspace-a:deploy

# Address the workspace by package name, or run a task in every workspace that has it
nadle @scope/workspace-a:deploy
nadle "*:deploy"

# Exclude a task in a workspace
nadle build --exclude workspace-b:build

# Run multiple tasks in parallel
nadle eslint prettier spell-check --parallel
```

Automatic workspace detection, flexible configuration, powerful task resolution, and orchestration features are documented in the [concepts](../../concepts/workspace.md) and [guides](../../guides/executing-task.md) sections for further reference.
