import { it, expect, describe } from "vite-plus/test";
import { getStdout, withFixture, workspaceFixture } from "setup";

const pkg = { dependencies: { lib: "workspace:*" } };

// The two-package case from the Turborepo and Nx migration guides.
function guideFixture(rootTasks: { name: string }[]) {
	return workspaceFixture({
		root: { tasks: rootTasks },
		workspaces: {
			"packages/lib": { tasks: [{ name: "build" }] },
			"packages/app": { pkg, tasks: [{ name: "build" }] }
		}
	});
}

describe("workspaces > migration guides", () => {
	it("orders upstream builds without a ^build equivalent", () =>
		withFixture({
			fixtureDir: "monorepo",
			files: guideFixture([{ name: "build" }]),
			testFn: async ({ exec }) => {
				await expect(getStdout(exec`packages:app:build`)).resolves.toRunInOrder("packages:lib:build", "packages:app:build");
			}
		}));

	it("fans a root task out to every workspace when the root registers it", () =>
		withFixture({
			fixtureDir: "monorepo",
			files: guideFixture([{ name: "build" }]),
			testFn: async ({ exec }) => {
				await expect(getStdout(exec`build`)).resolves.toRunInOrder("packages:lib:build", "packages:app:build", "build");
			}
		}));

	it("fans out to every workspace when the root does not register the task", () =>
		withFixture({
			fixtureDir: "monorepo",
			files: guideFixture([{ name: "lint" }]),
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`build`);

				expect(stdout).toRunInOrder("packages:lib:build", "packages:app:build");
				expect(stdout).not.toMatch(/Task build (STARTED|DONE)/);
			}
		}));

	it("skips an excluded workspace task named on the command line", () =>
		withFixture({
			fixtureDir: "monorepo",
			files: guideFixture([{ name: "build" }]),
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`packages:app:build packages:lib:build --exclude packages:lib:build`);

				expect(stdout).toContain("Task packages:app:build DONE");
				expect(stdout).not.toContain("Task packages:lib:build");
			}
		}));
});
