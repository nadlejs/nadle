import Process from "node:process";

import { execa } from "execa";
import { it, expect, describe } from "vite-plus/test";
import { settle, workspaceFixture, withGeneratedFixture } from "setup";

import { keyPaths } from "../__setup__/key-paths.js";

// One file per mode under __snapshots__/surface: an added key is a one-line diff to accept.
const snapshotOf = (name: string) => `../__snapshots__/surface/json-${name}.txt`;

// Git-backed `--since` hangs on nested Windows runners, as in options/since.test.ts.
const itPosix = Process.platform === "win32" ? it.skip : it;

const rootConfig = [
	'import { tasks, Inputs, Outputs } from "nadle";',
	'tasks.register("lint", { run: () => {}, inputs: [Inputs.dirs("src")], outputs: [Outputs.dirs("out")] });',
	'tasks.register("warn", { run: () => {}, inputs: [Inputs.dirs("src")] });',
	'tasks.register("build", { run: () => {}, dependsOn: ["lint"], group: "Build", description: "Build it" });',
	""
].join("\n");

const files = workspaceFixture({
	root: { rawConfig: rootConfig, extraFiles: { src: { "a.txt": "a" } } },
	workspaces: { "packages/two": { tasks: [{ name: "lint" }] }, "packages/one": { tasks: [{ name: "build" }] } }
});

const failing = workspaceFixture({
	root: { rawConfig: ['import { tasks } from "nadle";', 'tasks.register("boom", async () => { throw new Error("bad"); });', ""].join("\n") }
});

const parse = ({ stdout, stderr }: { stdout: string; stderr: string }): unknown => {
	if (stdout.trim() === "") {
		throw new Error(`No JSON document on stdout. stderr:\n${stderr}`);
	}

	return JSON.parse(stdout.replace(/^\[log\]\s*/, ""));
};

describe("JSON surface: key sets per mode", () => {
	const modes: [string, string, number?][] = [
		["list", "--list --json"],
		["list-workspaces", "--list-workspaces --json"],
		["dry-run", "build --dry-run --json"],
		["graph", "build --graph --json"],
		["explain", "build --explain lint --json"],
		["doctor", "--doctor --json"],
		["capabilities", "--capabilities", 3],
		["run", "build lint --json"],
		["run-summary", "build lint --json --summary"]
	];

	it.each(modes)("%s", (name, command, maxDepth) =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const result = await settle(exec`${command}`);

				await expect(keyPaths(parse(result), maxDepth)).toMatchFileSnapshot(snapshotOf(name));
			}
		})
	);

	it("run with a failed task", () =>
		withGeneratedFixture({
			files: failing,
			testFn: async ({ exec }) => {
				const result = await settle(exec`boom --json`);

				await expect(keyPaths(parse(result))).toMatchFileSnapshot(snapshotOf("run-failed"));
			}
		}));

	it("doctor on a broken graph", () =>
		withGeneratedFixture({
			testFn: async ({ exec }) => {
				const result = await settle(exec`--doctor --json`);

				await expect(keyPaths(parse(result))).toMatchFileSnapshot(snapshotOf("doctor-broken"));
			},
			files: workspaceFixture({
				root: {
					rawConfig: ['import { tasks } from "nadle";', 'tasks.register("lonely", { run: () => {}, dependsOn: ["ghost"] });', ""].join("\n")
				}
			})
		}));

	itPosix("dry-run with --since", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd, exec }) => {
				for (const args of [
					["init", "-q"],
					["config", "user.email", "t@example.dev"],
					["config", "user.name", "t"],
					["add", "-A"],
					["commit", "-qm", "base"]
				]) {
					await execa("git", args, { cwd });
				}

				const result = await settle(exec`build --dry-run --json --since HEAD`);

				await expect(keyPaths(parse(result))).toMatchFileSnapshot(snapshotOf("dry-run-since"));
			}
		})
	);
});
