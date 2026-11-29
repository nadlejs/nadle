import { it, expect, describe } from "vite-plus/test";
import { config, settle, fixture, getStdout, withGeneratedFixture } from "setup";

const files = fixture().packageJson("strict-names").config(config().task("build").task("deploy")).build();

describe("--strict-names", () => {
	it("fails with exit code 3 and a suggestion for a mistyped task name", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stdout, stderr, exitCode } = await settle(exec`biuld --strict-names`);

				expect(exitCode).toBe(3);
				expect(stderr).toContain("Did you mean");
				expect(stderr).toContain("build");
				expect(stdout).not.toRun("build");
			}
		}));

	it("fails for an abbreviated task name", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`dep --strict-names`);

				expect(exitCode).toBe(3);
				expect(stdout).not.toRun("deploy");
			}
		}));

	it("fails for a mistyped excluded task name", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { exitCode } = await settle(exec`build --exclude deplyo --strict-names`);

				expect(exitCode).toBe(3);
			}
		}));

	it("still runs an exact task name", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`build --strict-names`);

				expect(stdout).toRun("build");
			}
		}));

	it("keeps autocorrecting by default", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`biuld`);

				expect(stdout).toContain("Resolved tasks");
				expect(stdout).toRun("build");
			}
		}));
});
