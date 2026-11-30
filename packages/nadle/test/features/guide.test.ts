import Path from "node:path";
import Fs from "node:fs/promises";

import { exec, settle, getStdout } from "setup";
import { it, expect, describe } from "vite-plus/test";

const json = async (command: ReturnType<typeof exec>) => JSON.parse(await getStdout(command, { stripAnsi: false }));

describe("--guide", () => {
	it("prints the agent guide and the topics, offline, with exit code 0", async () => {
		const { stdout, exitCode } = await settle(exec`--guide`);

		expect(exitCode).toBe(0);
		expect(stdout).toContain("# Nadle for coding agents");
		expect(stdout).toContain("json-output");
	});

	it("serves every topic and section, and every guide link resolves", async () => {
		const { pages } = await json(exec`--guide --json`);

		expect(pages.length).toBeGreaterThan(1);

		for (const entry of pages) {
			const page = await json(exec`--guide ${entry.page} --json`);

			expect(page.text).toBeTruthy();
			expect(page.summary).toBeTruthy();

			for (const section of entry.sections) {
				expect((await json(exec`--guide ${entry.page}/${section} --json`)).text).toBeTruthy();
			}

			for (const link of page.text.matchAll(/nadle --guide ([\w/-]+)/g)) {
				const { exitCode } = await settle(exec`--guide ${link[1]}`);

				expect(exitCode).toBe(0);
			}
		}
	});

	it("fails on an unknown topic with a hint, exit code 1", async () => {
		const { stderr, exitCode } = await settle(exec`--guide zzz-no-such`);

		expect(exitCode).toBe(1);
		expect(stderr).toContain("Topics:");
		expect(stderr).toContain("--guide-search");
	});

	it("shows control characters of an unknown topic escaped", async () => {
		const { stderr } = await settle(exec`--guide ${"bad\u001b[31m topic"}`);

		expect(stderr).not.toContain("\u001b");
	});

	it("finds a topic and a flag by a word", async () => {
		const { items } = await json(exec`--guide-search cache --json`);
		const names = items.map((item: { name: string }) => item.name);

		expect(names).toContain("--no-cache");
		expect(names).toContain("ci");
	});

	it("points forward when nothing matches", async () => {
		const { stdout, exitCode } = await settle(exec`--guide-search no such topic anywhere`);

		expect(exitCode).toBe(0);
		expect(stdout).toContain("nadle --guide");
	});
});

describe("--help", () => {
	it("leads with examples and ends with the exit codes", async () => {
		const { stdout } = await settle(exec`--help`);

		expect(stdout.indexOf("Examples:")).toBeLessThan(stdout.indexOf("Execution options:"));
		expect(stdout.trimEnd()).toMatch(/Exit codes:[\s\S]*4 {2}The task graph contains a dependency cycle\.$/);
	});

	it("shows an example for completion", async () => {
		const { stdout } = await settle(exec`completion --help`);

		expect(stdout).toContain("Example:");
	});

	it("lists exactly the flags the generated CLI reference lists", async () => {
		const reference = await Fs.readFile(Path.resolve(import.meta.dirname, "../../../docs/docs/cli-reference.md"), "utf8");
		const documented = new Set([...reference.matchAll(/^\| `--([a-z-]+)`/gm)].map((match) => match[1]));
		const { stdout } = await settle(exec`--help`);
		const shown = new Set([...stdout.matchAll(/^\s+(?:-\w, )?--([a-z-]+)/gm)].map((match) => match[1]));

		for (const hidden of ["help", "version", "cache"]) {
			shown.delete(hidden);
		}

		expect([...shown].sort()).toEqual([...documented].sort());
	});
});

describe("declared JSON fields", () => {
	const commands: Record<string, () => ReturnType<typeof exec>> = {
		run: () => exec`hello --json`,
		list: () => exec`--list --json`,
		doctor: () => exec`--doctor --json`,
		graph: () => exec`copy --graph --json`,
		error: () => exec`no-such-task --json`,
		explain: () => exec`--explain copy --json`,
		"dry-run": () => exec`copy --dry-run --json`,
		"list-workspaces": () => exec`--list-workspaces --json`
	};

	const document = async (mode: string) => {
		if (mode !== "error") {
			return json(commands[mode]());
		}

		const { stderr } = await settle(commands[mode]());

		return JSON.parse(stderr.trim().split("\n").at(-1)!);
	};

	it("describes every mode in --capabilities with a schema, and the output matches", async () => {
		const stdout = await getStdout(exec`--capabilities`, { stripAnsi: false });
		const capabilities = JSON.parse(stdout.replace(/^\[log\]\s*/, ""));

		expect(capabilities.schemaVersion).toBe(1);
		expect(capabilities.exitCodes.map((entry: { code: number }) => entry.code)).toEqual([0, 1, 2, 3, 4]);
		expect(capabilities.json.map((entry: { mode: string }) => entry.mode).sort()).toEqual(Object.keys(commands).sort());

		for (const contract of capabilities.json) {
			const declared = contract.fields.map((field: { name: string }) => field.name);
			const required = contract.fields.filter((field: { optional?: boolean }) => !field.optional).map((field: { name: string }) => field.name);
			const actual = await document(contract.mode);
			const sample = contract.shape === "array" ? actual[0] : actual;

			expect(
				Object.keys(sample).filter((key) => !declared.includes(key)),
				`${contract.mode} undeclared keys`
			).toEqual([]);
			expect(
				required.filter((key: string) => !(key in sample)),
				`${contract.mode} missing keys`
			).toEqual([]);
			expect(contract.schema.type).toBe(contract.shape);
		}
	});
});
