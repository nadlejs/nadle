import Path from "node:path";

import { it, expect, describe } from "vite-plus/test";
import { settle, fixture, readConfig, withGeneratedFixture } from "setup";

import { isPathExists } from "../../src/core/utilities/fs.js";

const files = fixture()
	.packageJson("clean-cache")
	.configRaw(await readConfig("clean-cache.ts"))
	.file("input.txt", "input")
	.build();

const DEFAULT_CACHE_DIR = "node_modules/.cache/nadle";
const CUSTOM_CACHE_DIR = ".nadle-custom";

const cacheDirNames = [DEFAULT_CACHE_DIR, CUSTOM_CACHE_DIR];

describe.concurrent("--clean-cache", () => {
	it("should delete nothing and say what it would delete with --dry-run", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd, exec }) => {
				await exec`build`;

				const { stdout, exitCode } = await settle(exec`--clean-cache --dry-run`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("Would delete");
				expect(stdout).toContain(Path.normalize(DEFAULT_CACHE_DIR));
				expect(stdout).not.toContain("Cleaning cache");
				await expect(isPathExists(Path.join(cwd, DEFAULT_CACHE_DIR))).resolves.toBe(true);
			}
		}));

	it("should remove the default cache directory", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd, exec }) => {
				for (const cacheDirName of cacheDirNames) {
					await expect(isPathExists(Path.join(cwd, cacheDirName))).resolves.toBe(false);
				}

				await exec`build`;

				await expect(isPathExists(Path.join(cwd, DEFAULT_CACHE_DIR))).resolves.toBe(true);

				await exec`--clean-cache`;

				await expect(isPathExists(Path.join(cwd, DEFAULT_CACHE_DIR))).resolves.toBe(false);
			}
		}));

	it("should remove the custom cache directory", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd, exec }) => {
				for (const cacheDirName of cacheDirNames) {
					await expect(isPathExists(Path.join(cwd, cacheDirName))).resolves.toBe(false);
				}

				await exec`build --cache-dir ${CUSTOM_CACHE_DIR}`;

				await expect(isPathExists(Path.join(cwd, CUSTOM_CACHE_DIR))).resolves.toBe(true);

				await exec`--clean-cache --cache-dir ${CUSTOM_CACHE_DIR}`;

				await expect(isPathExists(Path.join(cwd, CUSTOM_CACHE_DIR))).resolves.toBe(false);
			}
		}));
});
