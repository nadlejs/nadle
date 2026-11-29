import stripAnsi from "strip-ansi";
import { it, expect, describe } from "vite-plus/test";
import { settle, fixture, withGeneratedFixture } from "setup";

const files = fixture()
	.packageJson("failure-message")
	.configRaw(
		[
			'import { tasks, Outputs, ExecTask } from "nadle";',
			"",
			'tasks.register("boom", () => { throw new Error("kaboom\\nsecond line"); });',
			'tasks.register("badExec", { run: ExecTask, options: { command: 123 as never, args: [] } });',
			'tasks.register("badInputs", { run: () => {}, inputs: [{ dir: "src" } as never], outputs: [Outputs.dirs("dist")] });'
		].join("\n")
	)
	.build();

describe("failure message in the default reporter", () => {
	it.each([
		["boom", "Task boom failed: kaboom"],
		["badExec", "First argument must be a string or a file URL"],
		["badInputs", "Unknown input declaration"]
	])("prints the message of %s without --stacktrace", (task, message) =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const result = await settle(exec`${task}`);
				const stdout = stripAnsi(result.stdout);

				expect(result.exitCode).toBe(1);
				expect(stdout).toContain(message);
				expect(stdout).not.toContain("second line");
				expect(stdout).not.toMatch(/\n\s+at /);
			}
		})
	);

	it("keeps the stack behind --stacktrace", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const result = await settle(exec`boom --stacktrace`);

				expect(stripAnsi(result.stderr)).toMatch(/\n\s+at /);
			}
		}));
});
