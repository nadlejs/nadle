import { it, expect, describe } from "vite-plus/test";

import { type Project, type Workspace, type RootWorkspace, resolveWorkspaceDependencies } from "../src/index.js";

function createWorkspace(overrides: Partial<Workspace> & { id: string; packageJson: Workspace["packageJson"] }): Workspace {
	return {
		dependencies: [],
		label: overrides.id,
		configFilePath: null,
		relativePath: `packages/${overrides.id}`,
		absolutePath: `/root/packages/${overrides.id}`,
		...overrides
	};
}

function createProject(workspaces: Workspace[], packageManager: string): Project {
	const rootWorkspace: RootWorkspace = {
		label: "",
		id: "root",
		dependencies: [],
		relativePath: ".",
		absolutePath: "/root",
		configFilePath: "/root/nadle.config.ts",
		packageJson: { version: "1.0.0", name: "test-root" }
	};

	return { workspaces, rootWorkspace, packageManager, currentWorkspaceId: "root" };
}

describe("resolveWorkspaceDependencies", () => {
	describe("pnpm", () => {
		it("should resolve workspace: protocol dependencies", () => {
			const workspaceA = createWorkspace({
				id: "pkg-a",
				packageJson: {
					version: "1.0.0",
					name: "@test/pkg-a",
					dependencies: { "@test/pkg-b": "workspace:*" }
				}
			});
			const workspaceB = createWorkspace({
				id: "pkg-b",
				packageJson: { version: "1.0.0", name: "@test/pkg-b" }
			});
			const project = createProject([workspaceA, workspaceB], "pnpm");

			const result = resolveWorkspaceDependencies(project);

			expect(result.workspaces[0].dependencies).toEqual(["pkg-b"]);
			expect(result.workspaces[1].dependencies).toEqual([]);
		});

		it("should ignore non-workspace dependencies", () => {
			const workspace = createWorkspace({
				id: "pkg-a",
				packageJson: {
					version: "1.0.0",
					name: "@test/pkg-a",
					dependencies: { lodash: "^4.17.21" }
				}
			});
			const project = createProject([workspace], "pnpm");

			const result = resolveWorkspaceDependencies(project);

			expect(result.workspaces[0].dependencies).toEqual([]);
		});
	});

	describe("yarn", () => {
		it("should resolve workspace: protocol dependencies", () => {
			const workspaceA = createWorkspace({
				id: "pkg-a",
				packageJson: {
					version: "1.0.0",
					name: "@test/pkg-a",
					devDependencies: { "@test/pkg-b": "workspace:^" }
				}
			});
			const workspaceB = createWorkspace({
				id: "pkg-b",
				packageJson: { version: "2.0.0", name: "@test/pkg-b" }
			});
			const project = createProject([workspaceA, workspaceB], "yarn");

			const result = resolveWorkspaceDependencies(project);

			expect(result.workspaces[0].dependencies).toEqual(["pkg-b"]);
		});
	});

	describe("npm", () => {
		it("should resolve wildcard version dependencies", () => {
			const workspaceA = createWorkspace({
				id: "pkg-a",
				packageJson: {
					version: "1.0.0",
					name: "@test/pkg-a",
					dependencies: { "@test/pkg-b": "*" }
				}
			});
			const workspaceB = createWorkspace({
				id: "pkg-b",
				packageJson: { version: "2.0.0", name: "@test/pkg-b" }
			});
			const project = createProject([workspaceA, workspaceB], "npm");

			const result = resolveWorkspaceDependencies(project);

			expect(result.workspaces[0].dependencies).toEqual(["pkg-b"]);
		});

		it("should resolve exact version match dependencies", () => {
			const workspaceA = createWorkspace({
				id: "pkg-a",
				packageJson: {
					version: "1.0.0",
					name: "@test/pkg-a",
					dependencies: { "@test/pkg-b": "^2.0.0" }
				}
			});
			const workspaceB = createWorkspace({
				id: "pkg-b",
				packageJson: { version: "2.0.0", name: "@test/pkg-b" }
			});
			const project = createProject([workspaceA, workspaceB], "npm");

			const result = resolveWorkspaceDependencies(project);

			expect(result.workspaces[0].dependencies).toEqual(["pkg-b"]);
		});

		it("should not resolve non-matching version dependencies", () => {
			const workspaceA = createWorkspace({
				id: "pkg-a",
				packageJson: {
					version: "1.0.0",
					name: "@test/pkg-a",
					dependencies: { "@test/pkg-b": "^3.0.0" }
				}
			});
			const workspaceB = createWorkspace({
				id: "pkg-b",
				packageJson: { version: "2.0.0", name: "@test/pkg-b" }
			});
			const project = createProject([workspaceA, workspaceB], "npm");

			const result = resolveWorkspaceDependencies(project);

			expect(result.workspaces[0].dependencies).toEqual([]);
		});
	});

	it("should throw for unsupported package manager", () => {
		const project = createProject([], "cargo");

		expect(() => resolveWorkspaceDependencies(project)).toThrow("Unsupported package manager: cargo");
	});

	it("should resolve bun dependencies by workspace protocol and by matching version", () => {
		const app = createWorkspace({
			id: "app",
			packageJson: { name: "app", version: "1.0.0", dependencies: { util: "^2.0.0", other: "^9.0.0", lib: "workspace:*" } }
		});
		const lib = createWorkspace({ id: "lib", packageJson: { name: "lib", version: "1.0.0" } });
		const util = createWorkspace({ id: "util", packageJson: { name: "util", version: "2.0.0" } });
		const other = createWorkspace({ id: "other", packageJson: { name: "other", version: "1.0.0" } });

		const result = resolveWorkspaceDependencies(createProject([app, lib, util, other], "bun"));

		expect(result.workspaces[0].dependencies).toEqual(["util", "lib"]);
	});

	it("should deduplicate dependencies", () => {
		const workspaceA = createWorkspace({
			id: "pkg-a",
			packageJson: {
				version: "1.0.0",
				name: "@test/pkg-a",
				dependencies: { "@test/pkg-b": "workspace:*" },
				devDependencies: { "@test/pkg-b": "workspace:*" }
			}
		});
		const workspaceB = createWorkspace({
			id: "pkg-b",
			packageJson: { version: "1.0.0", name: "@test/pkg-b" }
		});
		const project = createProject([workspaceA, workspaceB], "pnpm");

		const result = resolveWorkspaceDependencies(project);

		expect(result.workspaces[0].dependencies).toEqual(["pkg-b"]);
	});
});
