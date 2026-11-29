import Util from "node:util";

import { it, expect, describe } from "vite-plus/test";
import { config, settle, fixture, withGeneratedFixture } from "setup";

const cyclic = fixture()
	.packageJson("graph-checks")
	.config(
		config()
			.task("ok")
			.task("a")
			.taskWithConfig("b", { dependsOn: ["a"] })
			.taskWithConfig("ca", { dependsOn: ["cb"] })
			.taskWithConfig("cb", { dependsOn: ["ca"] })
			.taskWithConfig("lonely", { dependsOn: ["ghost"] })
	)
	.build();

describe.concurrent("--explain and --doctor on a broken graph", () => {
	it("explains a task whose subgraph is fine although another subgraph is broken", () =>
		withGeneratedFixture({
			files: cyclic,
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--explain b --json`);

				expect(exitCode).toBe(0);
				expect(JSON.parse(stdout)).toMatchObject({ label: "b", dependencies: ["a"], transitiveDependencies: ["a"] });
			}
		}));

	it("still fails when the requested task itself sits in a cycle", () =>
		withGeneratedFixture({
			files: cyclic,
			testFn: async ({ exec }) => {
				const { stderr, exitCode } = await settle(exec`--explain ca`);

				expect(exitCode).toBe(4);
				expect(stderr).toContain("Cycle detected");
			}
		}));

	it("doctor reports missing dependencies and cycles", () =>
		withGeneratedFixture({
			files: cyclic,
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor`);

				expect(exitCode).toBe(1);
				expect(stdout).toContain("lonely");
				expect(stdout).toContain("ghost");
				expect(stdout).toContain("Cycle detected");
			}
		}));

	it("doctor has a JSON form", () =>
		withGeneratedFixture({
			files: cyclic,
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor --json`);
				const report = JSON.parse(stdout) as { summary: { errors: number }; checks: { task?: string; status: string; message: string }[] };

				expect(exitCode).toBe(1);
				expect(report.summary.errors).toBe(2);
				expect(report.checks.filter(({ status }) => status === "error").map(({ task }) => task)).toContain("lonely");
				expect(Util.stripVTControlCharacters(stdout)).toBe(stdout);
			}
		}));

	it("doctor stays green on a valid graph", () =>
		withGeneratedFixture({
			testFn: async ({ exec }) => {
				const { exitCode } = await settle(exec`--doctor --json`);

				expect(exitCode).toBe(0);
			},
			files: fixture()
				.packageJson("graph-ok")
				.config(
					config()
						.task("a")
						.taskWithConfig("b", { dependsOn: ["a"] })
				)
				.build()
		}));
});
