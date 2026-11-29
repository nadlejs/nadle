import Path from "node:path";
import Fs from "node:fs/promises";
import Process from "node:process";

import { execa } from "execa";
import stripAnsi from "strip-ansi";
import type fixturify from "fixturify";
import { it, expect, describe } from "vite-plus/test";
import { settle, workspaceFixture, withGeneratedFixture } from "setup";

// The integration fixtures `git init` a temp dir that lives inside the already-
// checked-out repo on CI. On Windows that nesting (plus git's safe.directory rules
// and slower process spawns) makes the child `git` calls hang and time out, which is
// a test-environment artifact, not product behavior. The pure affected-set logic is
// covered cross-platform by test/unit/affected.test.ts; here we drive real git only
// on POSIX runners.
const itPosix = Process.platform === "win32" ? it.skip : it;

const project: fixturify.DirJSON = workspaceFixture({
	root: { tasks: [{ name: "build" }] },
	workspaces: {
		"packages/one": { tasks: [{ name: "build" }] },
		"packages/two": { tasks: [{ name: "build" }] }
	}
});

const chain: fixturify.DirJSON = workspaceFixture({
	root: { tasks: [{ name: "build" }] },
	workspaces: {
		"packages/core": { tasks: [{ name: "build" }] },
		"packages/app": { tasks: [{ name: "build" }], pkg: { dependencies: { lib: "workspace:*" } } },
		"packages/lib": { tasks: [{ name: "build" }], pkg: { dependencies: { core: "workspace:*" } } }
	}
});

async function gitInit(cwd: string) {
	await execa("git", ["init", "-q"], { cwd });
	await execa("git", ["config", "user.email", "test@nadle.dev"], { cwd });
	await execa("git", ["config", "user.name", "nadle test"], { cwd });
	await execa("git", ["add", "-A"], { cwd });
	await execa("git", ["commit", "-qm", "baseline"], { cwd });
}

const out = (result: Awaited<ReturnType<typeof settle>>) => stripAnsi(result.stdout);

describe("--since", () => {
	itPosix("runs only the task whose workspace changed", () =>
		withGeneratedFixture({
			files: project,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);
				await Fs.appendFile(Path.join(cwd, "packages/one/package.json"), "\n");

				const result = await settle(exec`build --since HEAD`);

				expect(result.exitCode).toBe(0);
				// packages:one:build ran; packages:two:build did not.
				expect(out(result)).toContain("packages:one:build");
				expect(out(result)).not.toContain("packages:two:build");
			}
		})
	);

	itPosix("reports when nothing is affected", () =>
		withGeneratedFixture({
			files: project,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);

				const result = await settle(exec`build --since HEAD`);

				expect(result.exitCode).toBe(0);
				expect(out(result)).toContain("No requested tasks were affected by changes since");
			}
		})
	);

	itPosix("errors on an invalid git ref", () =>
		withGeneratedFixture({
			files: project,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);

				const result = await settle(exec`build --since does-not-exist-ref`);

				expect(result.exitCode).not.toBe(0);
				expect(result.stderr).toContain("does-not-exist-ref");
			}
		})
	);

	itPosix("dry run prints the nothing-to-run message when nothing is affected", () =>
		withGeneratedFixture({
			files: project,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);

				const result = await settle(exec`build --since HEAD --dry-run`);

				expect(result.exitCode).toBe(0);
				expect(out(result)).toContain("No requested tasks were affected by changes since");
				expect(out(result)).not.toContain("Execution plan");
			}
		})
	);

	itPosix("dry run lists only the affected tasks", () =>
		withGeneratedFixture({
			files: project,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);
				await Fs.appendFile(Path.join(cwd, "packages/one/package.json"), "\n");

				const dryRun = out(await settle(exec`build --since HEAD --dry-run`));
				expect(dryRun).toContain("Task packages:one:build");
				expect(dryRun).not.toContain("Task packages:two:build");
			}
		})
	);

	itPosix("graph lists only the affected tasks", () =>
		withGeneratedFixture({
			files: project,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);
				await Fs.appendFile(Path.join(cwd, "packages/one/package.json"), "\n");

				const graph = out(await settle(exec`build --since HEAD --graph`));

				expect(graph).toContain("packages:one:build");
				expect(graph).not.toContain("packages:two:build");
			}
		})
	);

	itPosix("a requested root task does not widen the selection beyond the changed workspace", () =>
		withGeneratedFixture({
			files: chain,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);
				await Fs.appendFile(Path.join(cwd, "packages/core/package.json"), "\n");

				const dryRun = out(await settle(exec`build --since HEAD --dry-run`));

				expect(dryRun).toContain("Task packages:core:build");
				expect(dryRun).not.toContain("Task packages:lib:build");
				expect(dryRun).not.toContain("Task build");
			}
		})
	);

	itPosix("--since-dependents adds the transitive dependents and says why", () =>
		withGeneratedFixture({
			files: chain,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);
				await Fs.appendFile(Path.join(cwd, "packages/core/package.json"), "\n");

				const dryRun = out(await settle(exec`build --since HEAD --since-dependents --dry-run`));

				expect(dryRun).toContain("Changes since HEAD (including dependents)");
				expect(dryRun).toContain("packages:core: 1 changed file");
				expect(dryRun).toContain("packages:lib: dependent of packages:core");
				expect(dryRun).toContain("packages:app: dependent of packages:core");
				expect(dryRun).toContain("Task packages:app:build");
				expect(dryRun).not.toContain("Task build");
			}
		})
	);

	itPosix("a root file change selects the root task, which fans out to every workspace", () =>
		withGeneratedFixture({
			files: chain,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);
				await Fs.writeFile(Path.join(cwd, "pnpm-lock.yaml"), "lock\n");
				// `git diff <ref>` only sees tracked files, so stage the new one.
				await execa("git", ["add", "pnpm-lock.yaml"], { cwd });

				const dryRun = out(await settle(exec`build --since HEAD --dry-run`));

				expect(dryRun).toContain("root: root change (1 changed file; root files affect every workspace)");
				expect(dryRun).toContain("packages:core: dependency of a selected task");
				expect(dryRun).toContain("Task packages:app:build");
			}
		})
	);

	itPosix("--dry-run --json reports the base ref and the reason per workspace", () =>
		withGeneratedFixture({
			files: chain,
			testFn: async ({ cwd, exec }) => {
				await gitInit(cwd);
				await Fs.appendFile(Path.join(cwd, "packages/lib/package.json"), "\n");

				const { since } = JSON.parse((await settle(exec`build --since HEAD --since-dependents --dry-run --json`)).stdout);

				expect(since).toEqual({
					ref: "HEAD",
					includeDependents: true,
					workspaces: [
						{ reason: "dependency", workspace: "packages:core" },
						{ changedFiles: 1, reason: "changed", workspace: "packages:lib" },
						{ reason: "dependent", workspace: "packages:app", dependentOf: ["packages:lib"] }
					]
				});
			}
		})
	);
});
