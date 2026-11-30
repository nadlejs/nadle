import Path from "node:path";

import { it, expect, describe } from "vite-plus/test";
import { settle, config, fixture, withGeneratedFixture } from "setup";

describe.concurrent("doctor", () => {
	it("reports project health and exits zero on a clean project", () =>
		withGeneratedFixture({
			files: fixture().packageJson("doctor-clean").config(config().task("build")).build(),
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("Project resolved");
				expect(stdout).toContain("Doctor:");
			}
		}));

	it("warns about a task with inputs but no outputs", () =>
		withGeneratedFixture({
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("never cached");
				expect(stdout).toContain("1 warning(s)");
			},
			files: fixture()
				.packageJson("doctor-partial")
				.configRaw(
					['import { tasks, Inputs } from "nadle";', "", 'tasks.register("build", { run: () => {}, inputs: [Inputs.dirs("src")] });'].join("\n")
				)
				.dir("src")
				.build()
		}));

	it("warns about a cacheable task whose outputs are missing", () =>
		withGeneratedFixture({
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("no existing declared outputs");
			},
			files: fixture()
				.packageJson("doctor-stale")
				.configRaw(
					[
						'import { tasks, Inputs, Outputs } from "nadle";',
						"",
						'tasks.register("build", { run: () => {}, inputs: [Inputs.dirs("src")], outputs: [Outputs.dirs("dist")] });'
					].join("\n")
				)
				.dir("src")
				.build()
		}));

	it("warns when cacheVerdict has an empty inputs list", () =>
		withGeneratedFixture({
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("empty inputs list");
			},
			files: fixture()
				.packageJson("doctor-empty-inputs")
				.configRaw(['import { tasks } from "nadle";', "", 'tasks.register("check", { run: () => {}, inputs: [], cacheVerdict: true });'].join("\n"))
				.build()
		}));

	it("names the resolved path of a missing input file under workingDir", () =>
		withGeneratedFixture({
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain('Input file "src/a.txt" does not exist');
				expect(stdout).toContain(Path.join("sub", "src", "a.txt"));
				expect(stdout).toContain("sub");
			},
			files: fixture()
				.packageJson("doctor-missing-input")
				.configRaw(
					[
						'import { tasks, Inputs } from "nadle";',
						"",
						'tasks.register("check", { run: () => {}, workingDir: "sub", cacheVerdict: true, inputs: [Inputs.files("src/a.txt")] });'
					].join("\n")
				)
				.dir("sub")
				.build()
		}));

	it("groups a missing input file declared by several tasks into one finding", () =>
		withGeneratedFixture({
			files: fixture()
				.packageJson("doctor-missing-input-grouped")
				.configRaw(
					[
						'import { tasks, Inputs } from "nadle";',
						"",
						'tasks.register("one", { run: () => {}, inputs: [Inputs.files("gen.txt")] });',
						'tasks.register("two", { run: () => {}, inputs: [Inputs.files("gen.txt")] });'
					].join("\n")
				)
				.build(),
			testFn: async ({ exec }) => {
				const { stdout } = await settle(exec`--doctor`);

				expect(stdout.match(/does not exist/g)).toHaveLength(1);
				expect(stdout).toContain("Declared by: one, two.");

				const { checks } = JSON.parse((await settle(exec`--doctor --json`)).stdout);
				const missing = checks.filter((check: { message: string }) => check.message.includes("does not exist"));

				expect(missing).toHaveLength(1);
				expect(missing[0]).toMatchObject({ status: "warning", tasks: ["one", "two"] });
			}
		}));
});
