---
description: Nadle is a modern, type-safe, Gradle-inspired task runner for Node.js with parallel execution, caching, and monorepo support.
keywords: [nadle, task runner, Node.js, TypeScript, Gradle, build tool]
---

# Introduction

Nadle is a **modern**, **type-safe**, **Gradle-inspired** task runner for Node.js.
Built from the ground up with TypeScript, Nadle helps developers define and orchestrate project workflows with clarity, safety, and speed.

## Why Nadle?

- **Type-Safe by Design**
  Written in TypeScript with full type inference and compile-time validation for every task.

- **Smart Parallel Execution**
  Automatically runs independent tasks in parallel using worker threads while respecting declared dependencies.

- **Modern Architecture**
  Pure ESM, Node.js 22+ only. Zero legacy baggage.

- **Built-in Caching**
  Declare inputs and outputs for any task. Unchanged tasks are skipped automatically for fast incremental builds.

- **Intuitive Task Management**
  Simple and declarative `nadle.config.ts`. Group tasks, add descriptions, and define dependencies clearly.

- **Real-Time Feedback**
  Interactive footer shows scheduled, running, and completed tasks. Live progress tracking makes builds transparent.

- **Abbreviation Matching**
  Run tasks via short patterns (`b` for `build`) — fast and user-friendly CLI UX.

---

## Try Nadle Now

Use [StackBlitz](https://stackblitz.com/github/nadlejs/nadle/tree/main/packages/examples/basic?file=package.json) to try Nadle instantly in your browser.

Ready to install locally? See the [Installation Guide](./getting-started/installation.md).

---

## Status

Nadle is **pre-1.0**: the `nadle` package is at 0.x and the companion packages are at 0.0.x. The public API is not frozen
until v1.0, as the [roadmap](https://github.com/nadlejs/nadle/blob/main/ROADMAP.md) says.

- **Version policy.** Releases are cut with release-please configured to bump the minor version for a
  breaking change before 1.0. The [changelog](https://github.com/nadlejs/nadle/blob/main/packages/nadle/CHANGELOG.md)
  lists breaking changes under their own heading: 0.4.0, 0.5.0 and 0.6.0 each have one. 0.6.0 replaced the
  chained configuration form of `tasks.register` with a single keyed spec object. Pin the exact version you use and read the
  changelog before upgrading.
- **Newest features.** No feature is flagged experimental in the code. The most recently added ones, and so the
  least used, are the plugin system, `--watch` and `--since` (0.6.0) and the agent reporter (0.5.2).
- **Good fit.** TypeScript or JavaScript projects, single-package or pnpm, npm or yarn workspaces, that want a
  task graph with local caching and a typed config on Node.js 22 or later.
- **Not yet.** A shared remote cache (the cache is local only), a frozen API, and `--since` that also selects
  dependent workspaces.

---

## Requirements

- Node.js **22+**
- **ESM only**

---

## Feature Comparison

| Feature                | Nadle             | npm scripts    | Gulp          | Make       | Just        |
| ---------------------- | ----------------- | -------------- | ------------- | ---------- | ----------- |
| Type Safety            | Yes               | No             | No            | No         | No          |
| Modern Defaults        | ESM, Node 22+     | Limited        | Legacy        | Legacy     | Basic       |
| Parallel Execution     | Built-in          | No             | Manual        | Manual     | Manual      |
| Built-in Caching       | Yes               | No             | No            | Partial    | No          |
| Built-in Tasks         | Yes               | No             | Plugin-based  | No         | No          |
| Abbreviation Matching  | Yes               | No             | No            | No         | No          |
| Task Grouping/Metadata | Native            | No             | Manual        | No         | No          |
| CLI UX                 | Clean             | Verbose        | Verbose       | Complex    | Simple      |
| Config Format          | `nadle.config.ts` | `package.json` | `gulpfile.js` | `Makefile` | `.justfile` |

---

## Comparison with Turborepo and Nx

|                             | Nadle                                                | Turborepo               | Nx                               |
| --------------------------- | ---------------------------------------------------- | ----------------------- | -------------------------------- |
| Config format               | TypeScript (`nadle.config.ts`)                       | JSON (`turbo.json`)     | JSON (`nx.json`, `project.json`) |
| Upstream workspace ordering | Implicit, from `package.json` workspace dependencies | `^build` in `dependsOn` | `^build` in `dependsOn`          |
| Remote cache                | No, local only                                       | Yes                     | Yes                              |
| Run only what changed       | `--since <ref>`, requested tasks only                | `--affected`            | `nx affected`                    |
| Task graph output           | `--graph`                                            | `--graph`               | `nx graph`                       |

The Nadle column describes this repository's [specification](https://github.com/nadlejs/nadle/tree/main/spec)
and was checked against the built CLI. The Turborepo and Nx columns summarize those tools' own documentation and
can be out of date; check them before you decide. Migration steps are in
[Migrating from Turborepo](./guides/migrating/from-turborepo.md) and [Migrating from Nx](./guides/migrating/from-nx.md).

---

## Real-World Use Cases

Nadle works seamlessly in:

- Monorepo task orchestration
- CI/CD pipelines
- Frontend or full-stack builds
- Local dev automation

---

## Editor Support

TypeScript gives you IntelliSense and compile-time checks out of the box in any editor. Dedicated [VS Code](https://marketplace.visualstudio.com/items?itemName=nadlejs.nadle-vscode-extension) and [IntelliJ](https://github.com/nadlejs/intellij-plugin) plugins are available, and any LSP-capable editor can use the [@nadle/language-server](https://www.npmjs.com/package/@nadle/language-server).

---

## Contribute

Have ideas or feedback?
[Open an issue on GitHub](https://github.com/nadlejs/nadle/issues) — we welcome your input!

---

## Roadmap

- Guided tutorial and onboarding CLI
- Showcase examples and templates
