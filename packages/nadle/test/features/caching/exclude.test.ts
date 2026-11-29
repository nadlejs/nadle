import Path from "node:path";
import Fs from "node:fs/promises";

import { execa } from "execa";
import { isWindows } from "std-env";
import { it, expect, describe } from "vite-plus/test";
import { settle, cliPath, getStdout, withFixture } from "setup";

async function write(cwd: string, path: string, content: string) {
	await Fs.mkdir(Path.dirname(Path.join(cwd, path)), { recursive: true });
	await Fs.writeFile(Path.join(cwd, path), content);
}

describe.skipIf(isWindows).concurrent("input exclusion", () => {
	it("ignores a change under a negated file pattern", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-exclude",
			testFn: async ({ cwd, exec }) => {
				await write(cwd, "vendor/a.txt", "a");
				await write(cwd, "vendor/node_modules/pkg/b.txt", "b");
				await exec`files`;
				await write(cwd, "vendor/node_modules/pkg/b.txt", "changed");

				await expect(getStdout(exec`files`)).resolves.toSettle("files", "up-to-date");
				await expect(getStdout(exec`files --why`)).resolves.not.toContain("node_modules");
			}
		}));

	it("still re-runs for a change outside the excluded subtree", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-exclude",
			testFn: async ({ cwd, exec }) => {
				await write(cwd, "vendor/a.txt", "a");
				await exec`files`;
				await write(cwd, "vendor/a.txt", "changed");

				await expect(getStdout(exec`files --why`)).resolves.toContain("vendor/a.txt");
			}
		}));

	it("applies a negated pattern to a directory declaration", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-exclude",
			testFn: async ({ cwd, exec }) => {
				await write(cwd, "src/a.txt", "a");
				await write(cwd, "src/node_modules/pkg/b.txt", "b");
				await exec`dirs`;
				await write(cwd, "src/node_modules/pkg/b.txt", "changed");
				await write(cwd, "src/node_modules/pkg/c.txt", "added");

				await expect(getStdout(exec`dirs`)).resolves.toSettle("dirs", "up-to-date");
			}
		}));

	it("still rejects an entry that is neither a file nor a dir declaration", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-exclude",
			testFn: async ({ exec }) => {
				const result = await settle(exec`invalid`);

				expect(result.exitCode).toBe(1);
				expect(result.stdout).toContain("Unknown input declaration");
			}
		}));

	it(
		"fingerprints thousands of files under a low descriptor limit",
		() =>
			withFixture({
				copyAll: true,
				fixtureDir: "caching-exclude",
				testFn: async ({ cwd }) => {
					await Fs.mkdir(Path.join(cwd, "many"), { recursive: true });
					await Promise.all(Array.from({ length: 3000 }, (_, i) => Fs.writeFile(Path.join(cwd, "many", `f${i}.txt`), String(i))));

					const run = () =>
						execa("sh", ["-c", `ulimit -n 256 && exec "$0" --no-footer --max-workers 1 many`, cliPath], {
							cwd,
							timeout: 50_000,
							env: { CI: "false", TEST: "true", GITHUB_ACTIONS: undefined }
						});

					await expect(run()).resolves.toMatchObject({ exitCode: 0 });
					await expect(getStdout(run() as never)).resolves.toSettle("many", "up-to-date");
				}
			}),
		60_000
	);
});
