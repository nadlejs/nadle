import { it, expect, describe } from "vite-plus/test";

import { drive, ranBefore, createMockDeps } from "./__helpers__.js";
import { TaskScheduler } from "../../../src/core/engine/task-scheduler.js";

const workspaceDeps = { "packages:app": ["packages:lib"] };

describe.concurrent("TaskScheduler — per-task implicit dependency opt-out", () => {
	it("runs same-name tasks together when the dependent task opts out", () => {
		const deps = createMockDeps(
			[
				{ name: "test", workspaceId: "packages:lib" },
				{ name: "test", workspaceId: "packages:app", implicitDependencies: false }
			],
			{ workspaceDeps, parallel: true, implicitDependencies: true }
		);

		expect(new Set(drive(deps).waves[0])).toEqual(new Set(["packages:lib:test", "packages:app:test"]));
	});

	it("keeps the edge for other task names in the same workspace", () => {
		const deps = createMockDeps(
			[
				{ name: "build", workspaceId: "packages:lib" },
				{ name: "build", workspaceId: "packages:app" },
				{ name: "test", workspaceId: "packages:lib" },
				{ name: "test", workspaceId: "packages:app", implicitDependencies: false }
			],
			{ workspaceDeps, parallel: true, implicitDependencies: true }
		);

		expect(ranBefore(drive(deps).order, "packages:lib:build", "packages:app:build")).toBe(true);
	});

	it("keeps the root-last edge for an opted-out child", () => {
		const deps = createMockDeps(
			[{ name: "test" }, { name: "test", workspaceId: "packages:lib" }, { name: "test", workspaceId: "packages:app", implicitDependencies: false }],
			{ workspaceDeps, parallel: true, mainTaskIds: ["test"], implicitDependencies: true }
		);
		const { order, waves } = drive(deps);

		expect(new Set(waves[0])).toEqual(new Set(["packages:lib:test", "packages:app:test"]));
		expect(ranBefore(order, "packages:lib:test", "test")).toBe(true);
		expect(ranBefore(order, "packages:app:test", "test")).toBe(true);
	});

	it("does not report the skipped edge as an implicit dependency", () => {
		const deps = createMockDeps(
			[
				{ name: "test", workspaceId: "packages:lib" },
				{ name: "test", workspaceId: "packages:app", implicitDependencies: false }
			],
			{ workspaceDeps, parallel: true, implicitDependencies: true }
		);
		const scheduler = new TaskScheduler(deps).init();

		expect(scheduler.getImplicitDeps("packages:app:test")).toEqual([]);
	});

	it("still honors an explicit dependsOn when the task opts out", () => {
		const deps = createMockDeps(
			[
				{ name: "test", workspaceId: "packages:lib" },
				{ name: "test", workspaceId: "packages:app", implicitDependencies: false, dependsOn: "packages:lib:test" }
			],
			{ workspaceDeps, parallel: true, implicitDependencies: true }
		);

		expect(ranBefore(drive(deps).order, "packages:lib:test", "packages:app:test")).toBe(true);
	});
});
