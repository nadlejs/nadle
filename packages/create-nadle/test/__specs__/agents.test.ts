import Path from "node:path";
import Fs from "node:fs/promises";

import { execa } from "execa";
import { it, expect, describe } from "vite-plus/test";
import { cliPath, withFixture, PACKAGE_JSON, createPackageJson } from "setup";

const BEGIN = "<!-- nadle:begin -->";
const END = "<!-- nadle:end -->";

function files(name: string, extra: Record<string, string> = {}) {
	return {
		...extra,
		"package-lock.json": "{}",
		[PACKAGE_JSON]: createPackageJson(name, { devDependencies: { nadle: "*" } })
	};
}

describe("AGENTS.md section", () => {
	it("--yes creates AGENTS.md with the marked section", async () => {
		await withFixture({
			fixtureDir: "agents",
			files: files("agents-create"),
			testFn: async ({ cwd }) => {
				const { stdout } = await execa("node", [cliPath, "--yes"], { cwd });
				const text = await Fs.readFile(Path.join(cwd, "AGENTS.md"), "utf8");

				expect(stdout).toContain("Created AGENTS.md");
				expect(text.startsWith(BEGIN)).toBe(true);
				expect(text.trimEnd().endsWith(END)).toBe(true);
				expect(text).toContain("npx nadle --list --json");
				expect(text).toContain("https://nadle.dev/llms.txt");
			}
		});
	});

	it("--no-agents writes nothing", async () => {
		await withFixture({
			fixtureDir: "agents",
			files: files("agents-off"),
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes", "--no-agents"], { cwd });

				await expect(Fs.access(Path.join(cwd, "AGENTS.md"))).rejects.toThrow();
			}
		});
	});

	it("appends after existing text and updates in place on rerun", async () => {
		const before = "# Project rules\n\nBe kind.\n";

		await withFixture({
			fixtureDir: "agents",
			files: files("agents-rerun", { "AGENTS.md": before }),
			testFn: async ({ cwd }) => {
				const filePath = Path.join(cwd, "AGENTS.md");

				await execa("node", [cliPath, "--yes"], { cwd });

				const first = await Fs.readFile(filePath, "utf8");

				expect(first.startsWith(before + "\n" + BEGIN)).toBe(true);

				const edited = first.replace("Be kind.", "Be very kind.").replace("## Nadle", "## Stale") + "Tail.\n";

				await Fs.writeFile(filePath, edited);

				const { stdout } = await execa("node", [cliPath, "--yes"], { cwd });
				const second = await Fs.readFile(filePath, "utf8");

				expect(stdout).toContain("Updated AGENTS.md");
				expect(second).toBe(first.replace("Be kind.", "Be very kind.") + "Tail.\n");
				expect(second.split(BEGIN)).toHaveLength(2);

				const { stdout: again } = await execa("node", [cliPath, "--yes"], { cwd });

				expect(again).toContain("AGENTS.md is up to date");
			}
		});
	});

	it("leaves a file with an unpaired marker untouched", async () => {
		const broken = `Notes\n${BEGIN}\nno end here\n`;

		await withFixture({
			fixtureDir: "agents",
			files: files("agents-broken", { "AGENTS.md": broken }),
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes"], { cwd });

				expect(await Fs.readFile(Path.join(cwd, "AGENTS.md"), "utf8")).toBe(broken);
			}
		});
	});
});
