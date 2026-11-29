import Path from "node:path";
import Fs from "node:fs/promises";

import { execa } from "execa";
import { cliPath } from "setup";
import { it, expect, describe } from "vite-plus/test";

const { version } = JSON.parse(await Fs.readFile(Path.join(import.meta.dirname, "../../package.json"), "utf8"));

describe.concurrent("--version", () => {
	it("prints the package version", async () => {
		for (const flag of ["--version", "-v"]) {
			const { stdout, exitCode } = await execa("node", [cliPath, flag]);

			expect(exitCode).toBe(0);
			expect(stdout).toBe(version);
		}
	});

	// More than one argument skips the shortcut, so this exercises the full CLI.
	it("matches the full CLI's answer", async () => {
		const full = await execa("node", [cliPath, "--version", "--log-level", "error"]);

		expect(full.stdout).toBe(version);
	});
});
