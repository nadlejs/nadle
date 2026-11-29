import Path from "node:path";

import { it, expect, describe } from "vite-plus/test";
import { getStdout, createExec, expectPass, withFixture, workspaceFixture } from "setup";

// The context banner echoes the command line, which names the excluded task.
const afterContext = (stdout: string) => stdout.split("---------- Stdout ------------").at(-1) ?? "";

describe("workspaces > excluded tasks", () => {
	it("should not run excluded tasks", async () => {
		await withFixture({
			fixtureDir: "monorepo",
			testFn: async ({ cwd }) => {
				const exec = createExec({ cwd: Path.join(cwd, "packages", "one") });

				await expectPass(exec`check --exclude build`);
				await expectPass(exec`check --exclude two:build`);
				await expectPass(exec`check --exclude packages:two:build`);
			},
			files: workspaceFixture({
				root: { tasks: [{ name: "build" }], configure: { alias: { "packages/two": "two" } } },
				workspaces: {
					// Both workspaces intentionally share the package name "one".
					"packages/two": { name: "one", tasks: [{ name: "build" }, { name: "check", config: { dependsOn: ["build"] } }] },
					"packages/one": { tasks: [{ name: "build" }, { name: "check", config: { dependsOn: ["build", "two:build", "root:build"] } }] }
				}
			})
		});
	});

	describe("root run expanding to workspace tasks", () => {
		const workspaces = {
			"packages/b": { tasks: [{ name: "build" }] },
			"packages/lib": { tasks: [{ name: "build" }] },
			"packages/a": { tasks: [{ name: "build" }], pkg: { dependencies: { lib: "workspace:*" } } }
		};
		const withRootTask = workspaceFixture({ workspaces, root: { tasks: [{ name: "build" }] } });
		const withoutRootTask = workspaceFixture({ workspaces, root: { tasks: [{ name: "other" }] } });

		it("should skip an excluded workspace task when the root registers the task", async () => {
			await withFixture({
				files: withRootTask,
				fixtureDir: "monorepo",
				testFn: async ({ exec }) => {
					const stdout = await getStdout(exec`build --exclude packages:lib:build`);

					expect(stdout).not.toContain("Task packages:lib:build");
					expect(stdout).toContain("3 tasks executed");
					expect(stdout).toRun("packages:a:build");
					expect(stdout).toRun("packages:b:build");
					expect(stdout).toRun("build");

					const unrelated = await getStdout(exec`build -x packages:b:build`);

					expect(unrelated).not.toContain("Task packages:b:build");
					expect(unrelated).toContain("3 tasks executed");
				}
			});
		});

		it("should leave an excluded workspace task out of --dry-run and --graph", async () => {
			await withFixture({
				files: withRootTask,
				fixtureDir: "monorepo",
				testFn: async ({ exec }) => {
					const dryRun = await getStdout(exec`build -x packages:lib:build --dry-run`);
					const graph = await getStdout(exec`build -x packages:lib:build --graph`);

					expect(dryRun).toContain("packages:a:build");
					expect(dryRun).not.toContain("Task packages:lib:build");
					expect(graph).toContain("packages:a:build");
					expect(afterContext(graph)).not.toContain("packages:lib:build");
				}
			});
		});

		it("should skip an excluded workspace task when the root fans out without a root task", async () => {
			await withFixture({
				fixtureDir: "monorepo",
				files: withoutRootTask,
				testFn: async ({ exec }) => {
					const stdout = await getStdout(exec`build --exclude packages:lib:build`);

					expect(stdout).not.toContain("Task packages:lib:build");
					expect(stdout).toContain("2 tasks executed");
					expect(stdout).toRun("packages:a:build");
					expect(stdout).toRun("packages:b:build");
				}
			});
		});
	});
});
