import { type Logger } from "src/core/index.js";
import { type Project } from "@nadle/project-resolver";
import { it, vi, expect, describe } from "vite-plus/test";
import { ResolvedTask } from "src/core/interfaces/resolved-task.js";
import { TaskInputResolver } from "src/core/options/task-input-resolver.js";

const defaultLogger: Logger = {
	log: vi.fn(),
	info: vi.fn(),
	warn: vi.fn(),
	debug: vi.fn(),
	error: vi.fn(),
	getColumns: vi.fn()
};

const emptyPackageJson = { name: "", version: "" };

const project: Project = {
	packageManager: "",
	currentWorkspaceId: "frontend",
	rootWorkspace: {
		label: "",
		id: "root",
		relativePath: "",
		dependencies: [],
		configFilePath: "",
		absolutePath: "/path/to/root",
		packageJson: emptyPackageJson
	},
	workspaces: [
		{
			id: "frontend",
			relativePath: "",
			dependencies: [],
			label: "frontend",
			configFilePath: null,
			packageJson: emptyPackageJson,
			absolutePath: "/path/to/frontend"
		},
		{
			id: "backend",
			label: "backend",
			relativePath: "",
			dependencies: [],
			configFilePath: null,
			packageJson: emptyPackageJson,
			absolutePath: "/path/to/backend"
		}
	]
};

const TasksByWorkspace = {
	root: ["build", "deploy", "lint"],

	backend: ["build", "test"],
	frontend: ["build", "clean", "prepare", "dev", "test"]
};

describe.concurrent("TaskInputResolver", () => {
	const resolver = new TaskInputResolver(defaultLogger, (ws: string) => TasksByWorkspace[ws as "backend" | "root" | "frontend"]);

	describe("with strict names", () => {
		const strict = new TaskInputResolver(defaultLogger, (ws: string) => TasksByWorkspace[ws as "backend" | "root" | "frontend"], true);

		it("still resolves exact names, including the root fallback", () => {
			expect(strict.resolve(["build", "deploy", "backend:test"], project).map(ResolvedTask.getId)).toEqual([
				"frontend:build",
				"root:deploy",
				"backend:test"
			]);
		});

		it("rejects a mistyped task name with a suggestion", () => {
			expect(() => strict.resolve(["biuld"], project)).toThrowPlainMessage("Did you mean build?");
		});

		it("rejects a task name only the root fallback could correct", () => {
			expect(() => strict.resolve(["deplyo"], project)).toThrowPlainMessage("Did you mean deploy?");
		});

		it("rejects an abbreviated task name", () => {
			expect(() => strict.resolve(["dep"], project)).toThrowPlainMessage("Did you mean dev or deploy?");
		});

		it("rejects a mistyped workspace name with a suggestion", () => {
			expect(() => strict.resolve(["backe:build"], project)).toThrowPlainMessage("Did you mean backend?");
		});
	});

	it("resolves exact task names in target workspace", () => {
		expect(resolver.resolve(["build"], project).map(ResolvedTask.getId)).toEqual(["frontend:build"]);
		expect(resolver.resolve(["backend:build"], project).map(ResolvedTask.getId)).toEqual(["backend:build"]);
		expect(resolver.resolve(["root:build"], project).map(ResolvedTask.getId)).toEqual(["root:build"]);
	});

	it("throws when task not found in target workspace", () => {
		expect(() => resolver.resolve(["release"], project)).toThrowPlainMessage("Task release not found in frontend nor root workspace.");
	});

	it("resolves task from fallback workspace if not found in target", () => {
		expect(resolver.resolve(["deploy"], project).map(ResolvedTask.getId)).toEqual(["root:deploy"]);
	});

	it("suggests correct task name for typos in target workspace", () => {
		expect(resolver.resolve(["biuld"], project).map(ResolvedTask.getId)).toEqual(["frontend:build"]);
		expect(resolver.resolve(["backend:biuld"], project).map(ResolvedTask.getId)).toEqual(["backend:build"]);
		expect(resolver.resolve(["root:biuld"], project).map(ResolvedTask.getId)).toEqual(["root:build"]);
	});

	it("suggests correct task name for typos from fallback workspace", () => {
		expect(resolver.resolve(["deplyo"], project).map(ResolvedTask.getId)).toEqual(["root:deploy"]);
	});

	it("suggests correct workspace name for typos", () => {
		expect(resolver.resolve(["fronte:build"], project).map(ResolvedTask.getId)).toEqual(["frontend:build"]);
		expect(resolver.resolve(["backe:build"], project).map(ResolvedTask.getId)).toEqual(["backend:build"]);
	});

	it("throws when workspace not found", () => {
		expect(() => resolver.resolve(["unknown:build"], project)).toThrowPlainMessage("Workspace unknown not found.");
	});

	it("suggests correct task and workspace name for typos", () => {
		expect(resolver.resolve(["backe:biuld"], project).map(ResolvedTask.getId)).toEqual(["backend:build"]);
	});

	it("expands a glob pattern to all matching tasks in the target workspace", () => {
		expect(resolver.resolve(["pre*"], project).map(ResolvedTask.getId)).toEqual(["frontend:prepare"]);
		expect(resolver.resolve(["*e*"], project).map(ResolvedTask.getId)).toEqual([
			"frontend:clean",
			"frontend:prepare",
			"frontend:dev",
			"frontend:test"
		]);
	});

	it("expands a workspace-qualified glob within that workspace", () => {
		expect(resolver.resolve(["backend:*"], project).map(ResolvedTask.getId)).toEqual(["backend:build", "backend:test"]);
	});

	it("falls back to the root workspace when a glob matches nothing in the target workspace", () => {
		expect(resolver.resolve(["dep*"], project).map(ResolvedTask.getId)).toEqual(["root:deploy"]);
	});

	it("throws when a glob pattern matches no task", () => {
		expect(() => resolver.resolve(["nope*"], project)).toThrowPlainMessage("No task matching pattern nope* found in frontend nor root workspace.");
	});
});
