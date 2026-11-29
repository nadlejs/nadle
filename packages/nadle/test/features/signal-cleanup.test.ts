import Path from "node:path";
import Fs from "node:fs/promises";

import { it, expect, describe } from "vite-plus/test";
import { settle, fixture, poolWorkers, withGeneratedFixture } from "setup";

import { isPathExists } from "../../src/core/utilities/fs.js";

// A real child (and its own child) that only ends when signalled. Windows cannot deliver
// SIGINT/SIGTERM to a process, so the signal tests run on POSIX only.
const GRANDCHILD = "setInterval(() => {}, 1000);";
const CHILD = [
	'const { spawn } = require("node:child_process");',
	'const Fs = require("node:fs");',
	'const grandchild = spawn(process.execPath, ["-e", "' + GRANDCHILD + '"], { stdio: "ignore" });',
	'Fs.writeFileSync("grandchild.pid", String(grandchild.pid));',
	'Fs.writeFileSync("child.pid", String(process.pid));',
	"setInterval(() => {}, 1000);"
].join("\n");

const filesWithImport = fixture()
	.packageJson("signal-cleanup")
	.file("child.cjs", CHILD)
	.configRaw(`import { tasks, ExecTask } from "nadle";

tasks.register("serve", { run: ExecTask, options: { command: "node", args: ["child.cjs"] } });
`)
	.build();

const isAlive = (pid: number): boolean => {
	try {
		process.kill(pid, 0);

		return true;
	} catch {
		return false;
	}
};

async function waitFor(condition: () => boolean | Promise<boolean>, timeoutMs: number): Promise<boolean> {
	const deadline = Date.now() + timeoutMs;

	while (Date.now() < deadline) {
		if (await condition()) {
			return true;
		}

		await new Promise((resolve) => setTimeout(resolve, 50));
	}

	return await condition();
}

describe.skipIf(process.platform === "win32")("signal cleanup", () => {
	for (const workers of ["inline", "pool"] as const) {
		for (const signal of ["SIGINT", "SIGTERM"] as const) {
			it(
				`should stop exec children on ${signal} (${workers})`,
				() =>
					withGeneratedFixture({
						files: filesWithImport,
						testFn: async ({ cwd, exec }) => {
							const flags = workers === "pool" ? poolWorkers() : "--max-workers 1";
							const run = exec`serve ${flags}`;
							const pidFile = (name: string) => Path.join(cwd, name);
							const processIds: number[] = [];

							try {
								expect(await waitFor(() => isPathExists(pidFile("grandchild.pid")), 30_000)).toBe(true);

								for (const name of ["child.pid", "grandchild.pid"]) {
									processIds.push(Number(await Fs.readFile(pidFile(name), "utf8")));
								}

								run.kill(signal);

								const result = await Promise.race([settle(run), new Promise<"timeout">((r) => setTimeout(() => r("timeout"), 15_000))]);

								expect(result).not.toBe("timeout");
								expect(await waitFor(() => processIds.every((id) => !isAlive(id)), 5_000)).toBe(true);
							} finally {
								for (const id of processIds.filter(isAlive)) {
									process.kill(id, "SIGKILL");
								}

								run.kill("SIGKILL");
							}
						}
					}),
				90_000
			);
		}
	}
});
