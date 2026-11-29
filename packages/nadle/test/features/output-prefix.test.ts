import { it, expect, describe } from "vite-plus/test";
import { settle, fixture, withGeneratedFixture } from "setup";

const files = fixture()
	.packageJson("output-prefix")
	.configRaw(
		[
			'import { tasks } from "nadle";',
			'tasks.register("alpha", ({ context }) => context.logger.log("alpha one\\nalpha two"));',
			'tasks.register("beta", ({ context }) => { context.logger.log("beta one"); context.logger.warn("beta warn"); });'
		].join("\n")
	)
	.build();

describe("--output", () => {
	it("leaves task output untouched by default", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`alpha beta --parallel --max-workers 2`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("alpha one");
				expect(stdout).not.toContain("[alpha]");
			}
		}));

	it.each(["--max-workers 2", "--max-workers 1"])("prefixes every task output line with its task (%s)", (workers) =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stdout, stderr, exitCode } = await settle(exec`alpha beta --parallel ${workers} --output prefixed`);
				const lines = `${stdout}\n${stderr}`.split("\n");

				expect(exitCode).toBe(0);
				expect(lines).toContainEqual(expect.stringMatching(/\[alpha\] alpha one$/));
				expect(lines).toContainEqual(expect.stringMatching(/\[alpha\] alpha two$/));
				expect(lines).toContainEqual(expect.stringMatching(/\[beta\] beta one$/));
				expect(lines).toContainEqual(expect.stringMatching(/\[beta\] beta warn$/));
				// No task line may lose its prefix.
				expect(lines.filter((line) => /alpha (one|two)|beta (one|warn)/.test(line) && !/\[(alpha|beta)\] /.test(line))).toEqual([]);
			}
		})
	);

	it("rejects an unknown mode", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stderr, exitCode } = await settle(exec`alpha --output grouped`);

				expect(exitCode).toBe(1);
				expect(stderr).toContain("--output");
			}
		}));
});
