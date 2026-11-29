import { exec, settle, getStderr } from "setup";
import { it, expect, describe } from "vite-plus/test";

const HELP_SIGNS = ["Execution options:", "Examples:", "Commands:"];

describe("when the command line is malformed", () => {
	it("reports an unknown flag in one line with a suggestion", async () => {
		const { stdout, stderr, exitCode } = await settle(exec`build --no-chache`);

		expect(exitCode).toBe(1);
		expect(stderr).toContain("Unknown option --no-chache. Did you mean --no-cache?");
		expect(stderr).toContain("nadle --help");
		expect(stderr.trim().split("\n")).toHaveLength(1);

		for (const sign of HELP_SIGNS) {
			expect(stderr + stdout).not.toContain(sign);
		}
	});

	it("omits the suggestion when no flag is close", async () => {
		const stderr = await getStderr(exec`build --zzzzzzzz`);

		expect(stderr).toContain("Unknown option --zzzzzzzz.");
		expect(stderr).not.toContain("Did you mean");
	});

	it("names the flag and the value of an invalid worker count", async () => {
		const { stderr, exitCode } = await settle(exec`build --max-workers abc`);

		expect(exitCode).toBe(1);
		expect(stderr).toContain("--max-workers");
		expect(stderr).toContain("abc");
		expect(stderr).not.toContain("Execution options:");
	});

	it("names the flag, the value and the allowed values of an invalid choice", async () => {
		const { stderr, exitCode } = await settle(exec`build --log-level loud`);

		expect(exitCode).toBe(1);
		expect(stderr).toContain("Invalid value");
		expect(stderr).toContain("--log-level");
		expect(stderr).toContain("loud");
		expect(stderr).toContain("error, log, info, debug");
		expect(stderr).not.toContain("Execution options:");
	});

	it("keeps exit code 1 for a failing task", async () => {
		const { exitCode } = await settle(exec`throwable`);

		expect(exitCode).toBe(1);
	});
});
