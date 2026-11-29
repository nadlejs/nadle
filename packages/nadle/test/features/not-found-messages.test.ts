// cspell:ignore buidl
import stripAnsi from "strip-ansi";
import { it, expect, describe } from "vite-plus/test";
import { config, settle, fixture, withFixture, workspaceFixture, withGeneratedFixture } from "setup";

const typo = fixture()
	.packageJson("not-found-typo")
	.config(
		config()
			.task("build")
			.taskWithConfig("test", { dependsOn: ["buidl"] })
	)
	.build();
const emptyProject = fixture().packageJson("not-found-no-config").build();

const combined = (result: Awaited<ReturnType<typeof settle>>) => stripAnsi(result.stdout + result.stderr);
const count = (text: string, part: string) => text.split(part).length - 1;

describe("task-not-found messages", () => {
	it("prints an unknown task once", () =>
		withGeneratedFixture({
			files: typo,
			testFn: async ({ exec }) => {
				const output = combined(await settle(exec`xyz`));

				expect(count(output, "Task xyz not found")).toBe(1);
			}
		}));

	it("names both tasks and suggests the match for a dependsOn typo", () =>
		withGeneratedFixture({
			files: typo,
			testFn: async ({ exec }) => {
				const output = combined(await settle(exec`test`));

				expect(output).toContain("Task test depends on buidl, which is not registered in root workspace. Did you mean build?");
				expect(count(output, "not registered")).toBe(1);
				expect(output).not.toMatch(/\d+ tasks? (executed|failed)/);
			}
		}));

	it("suggests the same-named tasks of the other workspaces for a qualified name", () =>
		withFixture({
			fixtureDir: "monorepo",
			files: workspaceFixture({
				root: { tasks: [{ name: "build" }] },
				workspaces: { "packages/two": { tasks: [{ name: "test" }] }, "packages/one": { tasks: [{ name: "build" }] } }
			}),
			testFn: async ({ exec }) => {
				const output = combined(await settle(exec`packages:one:test`));

				expect(output).toContain("Did you mean packages:two:test?");
				expect(output).not.toContain("build");
			}
		}));

	it("runs a root name that only workspaces register instead of suggesting it", () =>
		withFixture({
			fixtureDir: "monorepo",
			files: workspaceFixture({
				root: { tasks: [{ name: "lint" }] },
				workspaces: { "packages/one": { tasks: [{ name: "test" }] }, "packages/two": { tasks: [{ name: "test" }] } }
			}),
			testFn: async ({ exec }) => {
				const output = combined(await settle(exec`test`));

				expect(output).not.toContain("Did you mean");
				expect(output).toContain("Task packages:one:test DONE");
				expect(output).toContain("Task packages:two:test DONE");
			}
		}));

	it("prints the config file pattern without a stray brace", () =>
		withGeneratedFixture({
			files: emptyProject,
			testFn: async ({ exec }) => {
				const output = combined(await settle(exec`build`));

				expect(output).toContain("No nadle.config.{js,mjs,ts,mts} found");
				expect(output).not.toContain("}}");
			}
		}));

	it("prints a dependency cycle once", () =>
		withGeneratedFixture({
			testFn: async ({ exec }) => {
				expect(count(combined(await settle(exec`a`)), "Cycle detected")).toBe(1);
			},
			files: fixture()
				.packageJson("not-found-cycle")
				.config(
					config()
						.taskWithConfig("a", { dependsOn: ["b"] })
						.taskWithConfig("b", { dependsOn: ["a"] })
				)
				.build()
		}));
});
