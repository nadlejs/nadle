// cspell:ignore packge
import stripAnsi from "strip-ansi";
import { it, expect, describe } from "vite-plus/test";
import { settle, withFixture, workspaceFixture } from "setup";

const tasks = [{ name: "t1" }, { name: "t2" }];

// Each test spawns several CLI runs; allow for a loaded machine.
describe("workspaces addressing", { timeout: 60_000 }, () => {
	const files = workspaceFixture({
		root: { tasks: [{ name: "t1" }] },
		workspaces: {
			"packages/a": { tasks },
			"packages/b": { tasks },
			"apps/ui": { tasks, name: "@org/ui" },
			"apps/core": { tasks, name: "core-app" },
			"packages/c": { tasks: [{ name: "t2" }] },
			"packages/core": { tasks, name: "core-pkg" }
		}
	});

	type Run = (...args: string[]) => Promise<{ plan: string[]; output: string; exitCode: number | undefined }>;

	// One fixture per test: building it is the slow part, a dry run is cheap.
	const inProject = (testFn: (run: Run) => Promise<void>) =>
		withFixture({
			files,
			fixtureDir: "monorepo",
			testFn: ({ exec }) =>
				testFn(async (...args) => {
					const { stdout, stderr, exitCode } = await settle(exec`${args.join(" ")} --dry-run`);
					const plan = [...stripAnsi(stdout).matchAll(/> Task (\S+)/g)].map(([, id]) => id);

					return { plan, exitCode, output: stripAnsi(stdout + stderr) };
				})
		});

	it("resolves a package name", () =>
		inProject(async (run) => {
			expect((await run("b:t1")).plan).toEqual(["packages:b:t1"]);
			expect((await run("@org/ui:t1")).plan).toEqual(["apps:ui:t1"]);
			expect((await run("core-pkg:t1")).plan).toEqual(["packages:core:t1"]);
		}));

	it("resolves a unique path suffix", () =>
		inProject(async (run) => {
			expect((await run("ui:t1")).plan).toEqual(["apps:ui:t1"]);
			expect((await run("packages:b:t1")).plan).toEqual(["packages:b:t1"]);
		}));

	it("fails with the candidates for an ambiguous suffix", () =>
		inProject(async (run) => {
			const { output, exitCode } = await run("core:t1");

			expect(exitCode).toBe(3);
			expect(output).toContain("Workspace core is ambiguous: it matches apps:core, packages:core. Use the full workspace id.");
		}));

	it("still suggests a close workspace when nothing addresses it", () =>
		inProject(async (run) => {
			const { output, exitCode } = await run("packages:x:t1");

			expect(exitCode).toBe(3);
			expect(output).toContain("Workspace packages:x not found.");
		}));

	it("expands a wildcard in the workspace part to the workspaces that have the task", () =>
		inProject(async (run) => {
			const { plan } = await run("*:t1");

			expect(plan).toEqual(expect.arrayContaining(["packages:a:t1", "packages:b:t1", "apps:ui:t1"]));
			expect(plan).not.toContain("t1");
			expect((await run("packages:*:t2")).plan).toEqual(["packages:a:t2", "packages:b:t2", "packages:c:t2", "packages:core:t2"]);
		}));

	it("combines a workspace wildcard with a task glob", () =>
		inProject(async (run) => {
			expect((await run("packages:c:t*")).plan).toEqual(["packages:c:t2"]);
			expect((await run("packages:*:t*")).plan).toContain("packages:c:t2");
		}));

	it("fails when a wildcard matches no workspace or no task", () =>
		inProject(async (run) => {
			expect((await run("nothing-*:t1")).exitCode).toBe(3);
			expect((await run("packages:c:nothing-*")).exitCode).toBe(3);
			expect((await run("packages:*:nothing")).exitCode).toBe(3);
		}));

	it("accepts a package name and a suffix with --strict-names, which only forbids corrections", () =>
		inProject(async (run) => {
			expect((await run("b:t1", "--strict-names")).plan).toEqual(["packages:b:t1"]);
			expect((await run("ui:t1", "--strict-names")).exitCode).toBe(0);
			expect((await run("packge:b:t1", "--strict-names")).exitCode).toBe(3);
		}));

	it("applies the same addressing to --exclude", () =>
		inProject(async (run) => {
			const { plan } = await run("packages:*:t2", "--exclude", "b:t2");

			expect(plan).not.toContain("packages:b:t2");
			expect(plan).toContain("packages:a:t2");
		}));
});
