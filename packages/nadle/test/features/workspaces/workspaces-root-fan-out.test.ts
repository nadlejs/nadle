import { it, expect, describe } from "vite-plus/test";
import { getStdout, getStderr, withFixture, workspaceFixture } from "setup";

describe("workspaces > root fan-out without a root task", () => {
	const files = workspaceFixture({
		root: { tasks: [{ name: "build" }] },
		workspaces: {
			"packages/a": { tasks: [{ name: "test" }] },
			"packages/b": { tasks: [{ name: "test" }], pkg: { dependencies: { a: "workspace:*" } } }
		}
	});

	it("should run the task in every workspace that registers it", async () => {
		await withFixture({
			files,
			fixtureDir: "monorepo",
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`test`);

				expect(stdout).toContain("Task packages:a:test DONE");
				expect(stdout).toContain("Task packages:b:test DONE");
				expect(stdout).toRunInOrder("packages:a:test", "packages:b:test");
			}
		});
	});

	it("should fan out under --parallel and --dry-run", async () => {
		await withFixture({
			files,
			fixtureDir: "monorepo",
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`test --parallel --dry-run`);

				expect(stdout).toContain("packages:a:test");
				expect(stdout).toContain("packages:b:test");
			}
		});
	});

	it("should still fail when no workspace registers the task", async () => {
		await withFixture({
			files,
			fixtureDir: "monorepo",
			testFn: async ({ exec }) => {
				await expect(getStderr(exec`lint`)).resolves.toContain("Task lint not found in root workspace.");
			}
		});
	});
});
