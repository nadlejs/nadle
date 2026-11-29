---
description: Install Nadle with npm, yarn, or pnpm and set up your first nadle.config.ts in minutes. Requires Node.js 22 or later.
keywords: [nadle, install, npm, yarn, pnpm, setup, getting started]
---

# Installation

Getting started with Nadle is straightforward. Follow these steps to add Nadle to your project.

## Prerequisites

Before installing Nadle, make sure you have:

- Node.js 22.x or later
- npm 10.x or later (or yarn/pnpm)
- TypeScript 5.8+ (recommended)

## Quick Start

The fastest way to start is the project scaffolder. Run it in the root of an existing project:

::: code-group

```bash [npm]
npm create nadle
```

```bash [yarn]
yarn create nadle
```

```bash [pnpm]
pnpm create nadle
```

:::

It detects your package manager, installs `nadle` as a dev dependency, turns the task-like
scripts in your `package.json` into tasks, and writes a `nadle.config.ts`. Pass `--yes` to skip the
prompts. When it finishes it prints the command that starts your first run, such as
`npx nadle build` with npm, `pnpm nadle build` with pnpm or `yarn nadle build` with yarn.

To keep your scripts as they are, run it with `--wrap`: every script becomes a task that runs it,
and you convert them one at a time. See [Adopt Nadle gradually](../guides/adopting-gradually.md).

## Manual Install

You can also install Nadle yourself with your preferred package manager:

::: code-group

```bash [npm]
npm install -D nadle
```

```bash [yarn]
yarn add -D nadle
```

```bash [pnpm]
pnpm add -D nadle
```

```bash [bun]
bun add -d nadle
```

:::

A local install does not put `nadle` on your shell `PATH`. Typing `nadle` in a terminal fails with
`command not found`; run it through your package manager instead. After installation, verify that
Nadle is working correctly:

::: code-group

```bash [npm]
npx nadle --version
```

```bash [yarn]
yarn nadle --version
```

```bash [pnpm]
pnpm nadle --version
```

:::

You should see the current version of Nadle printed to your terminal.

::: tip Scripts
Inside `package.json` scripts the local binaries are on the `PATH`, so a script can call `nadle`
directly and you can run it with `npm run`:

```json
{
	"scripts": {
		"build": "nadle build"
	}
}
```

:::

## Compatibility

| Area                  | Supported                            | Notes                                                                                            |
| --------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Node.js               | 22 and 24 (CI)                       | Older releases are untested. Below Node 20 Nadle stops with a one-line message.                  |
| Operating systems     | Linux, macOS, Windows (CI)           |                                                                                                  |
| Workspaces: pnpm      | `pnpm-workspace.yaml`                | Tested in CI.                                                                                    |
| Workspaces: npm, yarn | `workspaces` field of `package.json` | Read with or without a lockfile. Tested in CI.                                                   |
| Workspaces: bun       | `workspaces` field of `package.json` | Resolution is tested with fixtures; running under the bun runtime is untested.                   |
| Config files          | `.ts`, `.mts`, `.mjs`, `.js`         | ESM syntax only, in a package of either `type`. `require("nadle")` and `.cjs` are not supported. |

`nadle --doctor` warns when the `workspaces` field declares workspaces that were not resolved.

## Write nadle.config.ts

The `nadle.config.ts` file serves as the central entry point for defining and organizing your Nadle tasks.
It’s where task logic, metadata, and dependencies come together to form your build pipeline.
Copy the following template to create your first `nadle.config.ts` file:

```typescript
import { tasks } from "nadle";

tasks.register("hello", {
	run: async () => {
		console.log("Hello from nadle!");
	},
	group: "Greetings",
	description: "Say hello"
});

tasks.register("goodbye", {
	run: () => {
		console.log("Goodbye, tak!");
	},
	group: "Greetings",
	dependsOn: ["hello"],
	description: "Say goodbye"
});
```

This configuration defines two greeting tasks: `hello`, which logs a message, and `goodbye`,
which depends on `hello` and logs a farewell message.

Run it with:

```bash
npx nadle goodbye
```

You should see output like this (timings vary):

```
> Task hello STARTED
Hello from nadle!
✓ Task hello DONE 0ms
> Task goodbye STARTED
Goodbye, tak!
✓ Task goodbye DONE 0ms
RUN SUCCESSFUL in 5s
2 tasks executed
```

## Next steps

To run Nadle on a CI server, see [Using Nadle in CI](../guides/ci.md).

## Installing a release minutes after it ships

pnpm applies a `minimumReleaseAge` delay by default (reported for pnpm 12: 24 hours), so a release
published minutes ago can fail to install. The failure goes away by itself once the release is old
enough. Until then, exempt the exact version in `pnpm-workspace.yaml`.

```yaml
minimumReleaseAgeExclude:
  - nadle@0.6.0
```

If a follow-up release ships soon after, pnpm appends to the exemption rather than replacing it
(reported, for example `nadle@0.6.0 || 0.6.1`). Nothing prunes it, so the list grows silently.
Once the superseded version is past the age threshold, delete its entry. We recommend exempting only the
exact version you are installing, as above, so each entry is easy to retire; a range has no
single moment at which it becomes safe to remove.

::: info Note
The default delay and the appending behavior are reported by users, not verified against
pnpm's own documentation.
:::
