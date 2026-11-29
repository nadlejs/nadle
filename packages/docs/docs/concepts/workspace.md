---
description: Learn how Nadle discovers workspaces, resolves workspace identifiers, and manages per-workspace configuration in monorepo projects.
keywords: [nadle, workspace, monorepo, detection, configuration]
---

# Workspace

A **workspace** is typically a directory in the monorepo that contains its own code, configuration,
and optionally a Nadle config file. Each workspace can have its own configuration file (e.g., `nadle.config.js`, `nadle.config.ts`).
Note that, except for the root config file, all sub-workspace configuration files must be placed directly
at the first level inside the workspace directory—next to the package.json.

Nadle follows the same conventions and detection logic as popular package managers like
[npm](https://docs.npmjs.com/about-npm), [pnpm](https://pnpm.io/), and [yarn](https://yarnpkg.com/),
so any workspace recognized by those tools will be recognized by Nadle as well.

Workspaces are automatically detected based on your monorepo tool and project structure.
The root of the repository is also treated as a special workspace, known as the [root workspace](#root-workspace).

::: info

## Workspace Detection Algorithm

1. Starting from the current working directory, Nadle traverses up the directory tree to find a `package.json` file that contains a field named `nadle` with a nested field `root` set to `true`.
   - If found, that folder is treated as the root workspace.
   - Nadle then tries to detect the package manager by looking for its specific files (e.g., `pnpm-workspace.yaml` for pnpm, or a `workspaces` field inside `package.json`).
2. If no such `package.json` is found, Nadle re-traverses up to find a common setup for a supported package manager (npm, pnpm, yarn).
   - If found, Nadle resolves workspaces using the conventions and configuration of the detected package manager.
3. If no monorepo setup is detected, Nadle falls back to the closest ancestor directory that contains a `package.json` and treats it as a single-package project.
   - If no `package.json` is found in any ancestor directory, Nadle throws an error.

This approach ensures Nadle can work seamlessly with monorepos managed by popular tools, and allows explicit root workspace configuration for advanced setups.

:::

## Identifier

Nadle assigns each workspace an ID based on its relative path from the monorepo root, with slashes replaced by colons.

**Example:** Given the following project structure:

```text
my-monorepo/
├── other
│   └── package.json
├── packages/
│   └── app/
|       └── package.json
└── nadle.config.ts
```

The workspace IDs would be:

- `other` for `other` package
- `packages:app` for `packages/app` package
- The root workspace will always have the ID `root`.
-

## Root Workspace

The root workspace always exists in a Nadle project. Its ID is `root` by default, but you can change its label using the alias option (see [below section](#labels-and-aliases)).

When you run a task at the root level (e.g., `nadle build`), Nadle will:

- Expand the task to include all sub-workspace tasks with the same name, when the root workspace registers the task (an empty `tasks.register("build")` is enough).
- When `implicitDependencies` is enabled (the default), the root task automatically depends
  on all expanded child workspace tasks, so the root task runs **last** — after all child
  workspace instances complete.
- Sub-workspace tasks also respect implicit dependency ordering based on `package.json`
  workspace dependencies (e.g., if `app` depends on `lib`, then `lib:build` runs before
  `app:build`).

This ensures that root-level tasks orchestrate the same-named tasks across your monorepo,
running children in the correct dependency order before the root task finalizes.

If the root workspace does not register the task but other workspaces do, `nadle test` at the
root runs `test` in each of those workspaces, like a recursive package-manager run, so the root task is
optional. There is no root task in that case, so nothing is aggregated last; register an empty root task
(`tasks.register("test", {})`) for an aggregate that runs after all workspace tasks and a place for a shared
`dependsOn`. A mistyped name still reports the usual error.

::: info Note
The reverse is not true—running a task in a sub-workspace does not automatically trigger the root workspace's version of the task. Only the explicitly referenced workspace's task will run.
:::

## Labels and Aliases

You can assign labels (or aliases) to workspaces in your Nadle config to simplify how they’re displayed or referenced (e.g., using `app` instead of `package:app`).
To define these aliases, use the `alias` option in the configure function.

**Example:**

```ts
// nadle.config.ts at root of your monorepo
import { tasks, configure } from "nadle";

configure({
	alias: (workspacePath) => {
		if (workspacePath === "shared/api") {
			return "api";
		}
		// Add more mappings as needed
	}
});
```

With this setup, a task `build` inside `share:api` workspace can be specified as `api:build`.
