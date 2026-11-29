import Path from "node:path";
import Fs from "node:fs/promises";

import { isWindows } from "std-env";
import { getStdout, withFixture } from "setup";
import { it, expect, describe } from "vite-plus/test";

describe.skipIf(isWindows).concurrent("restoring missing outputs from the cache", () => {
	it("restores a deleted file output and a deleted directory output", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-file-output",
			testFn: async ({ cwd, exec }) => {
				await exec`gen-file gen-dir`;
				await Fs.rm(Path.join(cwd, "out"), { recursive: true });
				await Fs.rm(Path.join(cwd, "build"), { recursive: true });

				const stdout = await getStdout(exec`gen-file gen-dir`);

				expect(stdout).toSettle("gen-file", "from-cache");
				expect(stdout).toSettle("gen-dir", "from-cache");
				await expect(Fs.readFile(Path.join(cwd, "out", "result.txt"), "utf8")).resolves.toBe("generated");
				await expect(Fs.readFile(Path.join(cwd, "build", "result.txt"), "utf8")).resolves.toBe("generated");
			}
		}));

	it("runs the task when inputs changed and the file output is missing", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-file-output",
			testFn: async ({ cwd, exec }) => {
				await exec`gen-file`;
				await Fs.rm(Path.join(cwd, "out"), { recursive: true });
				await Fs.writeFile(Path.join(cwd, "input.txt"), "changed\n");

				await expect(getStdout(exec`gen-file`)).resolves.toSettle("gen-file", "done");
				await expect(Fs.readFile(Path.join(cwd, "out", "result.txt"), "utf8")).resolves.toBe("generated");
			}
		}));
});
