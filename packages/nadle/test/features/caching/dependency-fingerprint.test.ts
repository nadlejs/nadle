import { isWindows } from "std-env";
import { it, expect, describe } from "vite-plus/test";
import { getStdout, withFixture, createFileModifier } from "setup";

describe.skipIf(isWindows).concurrent("dependency fingerprint caching", () => {
	it("should execute both tasks on first run", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-dependency",
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`compile-b`);

				expect(stdout).toSettle("compile-a", "done");
				expect(stdout).toSettle("compile-b", "done");
			}
		}));

	it("should be up-to-date on second run when no inputs change", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-dependency",
			testFn: async ({ exec }) => {
				await exec`compile-b`;

				const stdout = await getStdout(exec`compile-b`);

				expect(stdout).toSettle("compile-a", "up-to-date");
				expect(stdout).toSettle("compile-b", "up-to-date");
			}
		}));

	it("should re-execute downstream task when upstream input changes", { timeout: 60_000 }, () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-dependency",
			testFn: async ({ cwd, exec }) => {
				const fileModifier = createFileModifier(cwd);

				await exec`compile-b`;
				await fileModifier.apply([{ type: "modify", newContent: "changed", path: "src-a/input.txt" }]);

				const stdout = await getStdout(exec`compile-b`);

				expect(stdout).toSettle("compile-a", "done");
				expect(stdout).toSettle("compile-b", "done");
			}
		})
	);

	it("should rerun downstream when upstream is restored from cache to an older state", { timeout: 90_000 }, () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-dependency",
			testFn: async ({ cwd, exec }) => {
				const fileModifier = createFileModifier(cwd);
				const setSource = (newContent: string) =>
					fileModifier.apply([{ newContent, type: "modify", path: "src-a/input.txt" }]);

				await setSource("first");
				await exec`compile-b`;
				await setSource("second");
				await exec`compile-b`;
				await setSource("first");

				const stdout = await getStdout(exec`compile-b`);

				expect(stdout).toSettle("compile-a", "from-cache");
				// compile-b last ran against the "second" outputs: it must not stay up-to-date.
				expect(stdout).not.toSettle("compile-b", "up-to-date");
			}
		})
	);

	it("should keep downstream up-to-date when only downstream input changes", { timeout: 60_000 }, () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching-dependency",
			testFn: async ({ cwd, exec }) => {
				const fileModifier = createFileModifier(cwd);

				await exec`compile-b`;
				await fileModifier.apply([{ type: "modify", newContent: "changed", path: "src-b/input.txt" }]);

				const stdout = await getStdout(exec`compile-b`);

				expect(stdout).toSettle("compile-a", "up-to-date");
				expect(stdout).toSettle("compile-b", "done");
			}
		})
	);
});
