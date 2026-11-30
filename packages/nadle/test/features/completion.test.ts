import { it, expect, describe } from "vite-plus/test";
import { PACKAGE_JSON } from "@nadle/project-resolver";
import {
	settle,
	config,
	fixture,
	createExec,
	CONFIG_FILE,
	withFixture,
	PNPM_WORKSPACE,
	createNadleConfig,
	createPackageJson,
	createPnpmWorkspace,
	withGeneratedFixture
} from "setup";

describe.concurrent("shell completion", () => {
	it("prints a completion script for the `completion` command", () =>
		withGeneratedFixture({
			files: fixture().packageJson("completion-script").config(config().task("build")).build(),
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`completion`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("nadle-completions");
				expect(stdout).toContain("--get-yargs-completions");
			}
		}));

	it("fails on an unknown flag like the default command does", () =>
		withGeneratedFixture({
			files: fixture().packageJson("completion-unknown-flag").config(config().task("build")).build(),
			testFn: async ({ exec }) => {
				const { stdout, stderr, exitCode } = await settle(exec`completion --no-such-flag`);

				expect(exitCode).toBe(1);
				expect(stdout).not.toContain("nadle-completions");
				expect(stderr).toContain("Unknown option --no-such-flag");
			}
		}));

	it("completes live task names from the config", () =>
		withGeneratedFixture({
			files: fixture().packageJson("completion-tasks").config(config().task("build").task("lint").task("test")).build(),
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--get-yargs-completions nadle ${""}`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("build");
				expect(stdout).toContain("lint");
				expect(stdout).toContain("test");
			}
		}));

	it("annotates task completions with descriptions in zsh", () =>
		withGeneratedFixture({
			files: fixture()
				.packageJson("completion-zsh-desc")
				.config(config().taskWithConfig("build", { description: "Build the project" }).task("lint"))
				.build(),
			testFn: async ({ cwd }) => {
				const exec = createExec({ cwd, autoDisabledSummary: false, env: { SHELL: "/bin/zsh" }, autoInjectMaxWorkers: false });
				const { stdout, exitCode } = await settle(exec`--get-yargs-completions nadle ${""}`);

				expect(exitCode).toBe(0);
				// A task with a description carries `name:description`; one without stays bare.
				expect(stdout).toContain("build:Build the project");
				expect(stdout).toContain("lint");
				expect(stdout).not.toContain("lint:");
			}
		}));

	it("emits bare task names in shells without description support", () =>
		withGeneratedFixture({
			files: fixture()
				.packageJson("completion-bash-desc")
				.config(config().taskWithConfig("build", { description: "Build the project" }))
				.build(),
			testFn: async ({ cwd }) => {
				const exec = createExec({ cwd, autoDisabledSummary: false, autoInjectMaxWorkers: false, env: { SHELL: "/bin/bash" } });
				const { stdout, exitCode } = await settle(exec`--get-yargs-completions nadle ${""}`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("build");
				expect(stdout).not.toContain("Build the project");
			}
		}));

	describe("flags and option values", () => {
		const files = fixture().packageJson("completion-flags").config(config().task("build").task("lint").task("test")).build();

		it("completes flags for a partial flag", () =>
			withGeneratedFixture({
				files,
				testFn: async ({ exec }) => {
					const { stdout, exitCode } = await settle(exec`--get-yargs-completions nadle --cont`);

					expect(exitCode).toBe(0);
					expect(stdout).toContain("--continue");
					expect(stdout).not.toContain("build");
				}
			}));

		it("completes all flags for a bare dash", () =>
			withGeneratedFixture({
				files,
				testFn: async ({ exec }) => {
					const { stdout, exitCode } = await settle(exec`--get-yargs-completions nadle -`);

					expect(exitCode).toBe(0);
					expect(stdout).toContain("--list");
					expect(stdout).toContain("--log-level");
					expect(stdout).not.toContain("build");
				}
			}));

		it("offers the choices of an enum flag instead of task names", () =>
			withGeneratedFixture({
				files,
				testFn: async ({ exec }) => {
					const { stdout, exitCode } = await settle(exec`--get-yargs-completions nadle --log-level`);

					expect(exitCode).toBe(0);
					expect(stdout.split("\n")).toEqual(expect.arrayContaining(["error", "log", "info", "debug"]));
					expect(stdout).not.toContain("build");
				}
			}));

		it("still completes task names after a value-less flag", () =>
			withGeneratedFixture({
				files,
				testFn: async ({ exec }) => {
					const { stdout } = await settle(exec`--get-yargs-completions nadle --list bu`);

					expect(stdout).toContain("build");
				}
			}));
	});

	it("escapes colons in every zsh task name, with or without a description", () =>
		withFixture({
			fixtureDir: "monorepo",
			files: {
				[PNPM_WORKSPACE]: createPnpmWorkspace(),
				[PACKAGE_JSON]: createPackageJson("root"),
				[CONFIG_FILE]: createNadleConfig({ tasks: [{ name: "build" }] }),
				packages: {
					app: {
						[PACKAGE_JSON]: createPackageJson("app"),
						[CONFIG_FILE]: createNadleConfig({
							tasks: [{ name: "build", config: { description: "Build app" } }, { name: "test" }]
						})
					}
				}
			},
			testFn: async ({ cwd }) => {
				const exec = createExec({ cwd, autoDisabledSummary: false, env: { SHELL: "/bin/zsh" }, autoInjectMaxWorkers: false });
				const { stdout } = await settle(exec`--get-yargs-completions nadle ${""}`);

				expect(stdout).toContain("packages\\:app\\:build:Build app");
				expect(stdout).toContain("packages\\:app\\:test");
				expect(stdout).not.toMatch(/packages:app/);
			}
		}));

	it("prints help for `completion --help` instead of the script", () =>
		withGeneratedFixture({
			files: fixture().packageJson("completion-help").config(config().task("build")).build(),
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`completion --help`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("nadle completion");
				expect(stdout).not.toContain("###-begin-");
			}
		}));
});
