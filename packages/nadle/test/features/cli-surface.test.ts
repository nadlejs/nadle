import Path from "node:path";
import Fs from "node:fs/promises";

import { it, expect, describe } from "vite-plus/test";
import { config, settle, fixture, withGeneratedFixture } from "setup";

import * as Errors from "../../src/core/utilities/nadle-error.js";

const SPEC = Path.resolve(import.meta.dirname, "../../../../spec/12-error-handling.md");
const SRC = Path.resolve(import.meta.dirname, "../../src");

/** Exit code per NadleError subclass, read from the exported classes. */
function codesFromSource(): string[] {
	return Object.entries(Errors)
		.filter(([, value]) => typeof value === "function" && value.prototype instanceof Errors.NadleError)
		.map(([name, value]) => `${name} ${new (value as new (message: string) => Errors.NadleError)("x").errorCode}`)
		.sort();
}

async function codesFromSpec(): Promise<string[]> {
	const table = (await Fs.readFile(SPEC, "utf8")).split("\n").filter((line) => /^\| `\w+Error` +\| `\d+` /.test(line));

	return table
		.map((line) => line.split("|").map((cell) => cell.replaceAll("`", "").trim()))
		.map(([, name, code]) => `${name} ${code}`)
		.sort();
}

describe("error codes", () => {
	it("agree between the source classes and the spec table, and match the snapshot", async () => {
		const fromSource = codesFromSource();

		expect(fromSource).toEqual(await codesFromSpec());
		// Plain failures and CLI usage errors exit with 1 and have no class of their own.
		await expect(fromSource.join("\n") + "\n").toMatchFileSnapshot("../__snapshots__/surface/error-codes.txt");
	});
});

const project = fixture()
	.packageJson("surface-errors")
	.config(
		config()
			.task("boom", 'async () => { throw new Error("bad"); }')
			.task("boom2", 'async () => { throw new Error("worse"); }')
			.taskWithConfig("lonely", { dependsOn: ["ghost"] })
			.taskWithConfig("ca", { dependsOn: ["cb"] })
			.taskWithConfig("cb", { dependsOn: ["ca"] })
	)
	.build();

/** The record is the one stderr line that is a JSON object. */
function recordKeys(stderr: string): string {
	const line = stderr.split("\n").find((candidate) => candidate.startsWith("{") && candidate.endsWith("}"));

	// Failures without a record are pinned as "(no record)" so adding one is a visible diff.
	if (line === undefined) {
		return "(no record)";
	}

	return Object.keys(JSON.parse(line) as object)
		.sort()
		.join(", ");
}

describe("structured error record: key set per failure", () => {
	const scenarios: [string, string, number][] = [
		["unknown-task", "zzzzzzzz --json", 3],
		["missing-dependency", "lonely --json", 3],
		["failed-task", "boom --json", 1],
		["failed-tasks", "boom boom2 --continue --json", 1],
		["cycle", "ca --json", 4],
		["usage-error", "--no-such-flag --json", 1]
	];

	it("matches the snapshot", async () => {
		const lines: string[] = [];

		await withGeneratedFixture({
			files: project,
			testFn: async ({ exec }) => {
				for (const [name, command, exitCode] of scenarios) {
					const result = await settle(exec`${command}`);

					expect(result.exitCode).toBe(exitCode);
					lines.push(`${name} (exit ${exitCode}): ${recordKeys(result.stderr)}`);
				}
			}
		});

		await expect(lines.join("\n") + "\n").toMatchFileSnapshot("../__snapshots__/surface/error-record.txt");
	});
});

describe("write modes", () => {
	const modes = [
		"--list",
		"--list-workspaces",
		"--doctor",
		"--capabilities",
		"--show-config",
		"lonely --dry-run",
		"lonely --graph",
		"lonely --explain lonely",
		"--clean-cache",
		"--clean-cache --dry-run",
		"--guide",
		"--guide-search cache",
		"emit"
	];

	it("classifies each mode by whether it changes the project tree", async () => {
		const lines: string[] = [];

		await withGeneratedFixture({
			files: fixture()
				.packageJson("surface-writes")
				.configRaw(
					[
						'import { tasks, Inputs, Outputs } from "nadle";',
						'import Fs from "node:fs";',
						'tasks.register("emit", () => Fs.writeFileSync("emitted.txt", "x"));',
						'tasks.register("cached", { run: () => Fs.writeFileSync("out/x.txt", "x"), inputs: [Inputs.dirs("src")], outputs: [Outputs.dirs("out")] });',
						'tasks.register("lonely", () => {});',
						""
					].join("\n")
				)
				.dir("src")
				.dir("out")
				.build(),
			testFn: async ({ cwd, exec }) => {
				// Warm the cache so --clean-cache has something to delete.
				await settle(exec`cached`);

				for (const mode of modes) {
					await Fs.rm(Path.join(cwd, "emitted.txt"), { force: true });
					const before = await Fs.readdir(cwd);
					const cacheBefore = await Fs.readdir(Path.join(cwd, "node_modules/.cache"), { recursive: true }).catch(() => []);
					const result = await settle(exec`${mode}`);
					const after = await Fs.readdir(cwd);
					const cacheAfter = await Fs.readdir(Path.join(cwd, "node_modules/.cache"), { recursive: true }).catch(() => []);

					expect(result.exitCode).toBe(0);
					lines.push(`${mode}: ${JSON.stringify([before, cacheBefore]) === JSON.stringify([after, cacheAfter]) ? "read-only" : "writes"}`);
				}
			}
		});

		await expect(lines.sort().join("\n") + "\n").toMatchFileSnapshot("../__snapshots__/surface/write-modes.txt");
	}, 90_000);
});

describe("environment variables", () => {
	it("lists every variable the source reads", async () => {
		const names = new Set<string>();
		const entries = await Fs.readdir(SRC, { recursive: true });

		for (const entry of entries.filter((name) => name.endsWith(".ts"))) {
			const text = await Fs.readFile(Path.join(SRC, entry), "utf8");

			for (const match of text.matchAll(/\b(?:process|Process)\.env\.([A-Z][A-Z0-9_]*)|\benv\.([A-Z][A-Z0-9_]*)/g)) {
				names.add(match[1] ?? match[2]);
			}
		}

		// std-env reads CI and similar variables on our behalf; list what we import from it.
		for (const entry of entries.filter((name) => name.endsWith(".ts"))) {
			const text = await Fs.readFile(Path.join(SRC, entry), "utf8");

			for (const match of text.matchAll(/import \{([^}]*)\} from "std-env"/g)) {
				match[1]
					.split(",")
					.map((name) => name.trim())
					.filter(Boolean)
					.forEach((name) => names.add(`std-env:${name}`));
			}
		}

		await expect([...names].sort().join("\n") + "\n").toMatchFileSnapshot("../__snapshots__/surface/env-vars.txt");
	});
});
