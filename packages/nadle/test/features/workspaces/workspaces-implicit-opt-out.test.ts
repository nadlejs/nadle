import { it, expect, describe } from "vite-plus/test";
import { getStdout, withFixture, workspaceFixture } from "setup";

describe("workspaces > per-task implicit dependency opt-out", () => {
	const files = workspaceFixture({
		root: { tasks: [{ name: "build" }, { name: "test" }] },
		workspaces: {
			"packages/lib": { tasks: [{ name: "build" }, { name: "test" }] },
			"packages/app": {
				pkg: { dependencies: { lib: "workspace:*" } },
				tasks: [{ name: "build" }, { name: "test", config: { implicitDependencies: false } }]
			}
		}
	});

	it("should not show the workspace edge for the opted-out task but keep the root-last edge", async () => {
		await withFixture({
			files,
			fixtureDir: "monorepo",
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`test --parallel --dry-run`);

				expect(stdout).toMatch(/Task packages:app:test\s*$/m);
				expect(stdout).not.toMatch(/Task packages:app:test \(after/);
				expect(stdout).toMatch(/Task test \(after .*packages:app:test.*implicit/);
			}
		});
	});

	it("should keep the workspace edge for other tasks of the same workspace", async () => {
		await withFixture({
			files,
			fixtureDir: "monorepo",
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`build --parallel --dry-run`);

				expect(stdout).toMatch(/packages:app:build.*implicit/);
			}
		});
	});

	it("should run the root task after both children", async () => {
		await withFixture({
			files,
			fixtureDir: "monorepo",
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`test --parallel`);

				expect(stdout).toRunInOrder("packages:lib:test", "test");
				expect(stdout).toRunInOrder("packages:app:test", "test");
			}
		});
	});
});
