import stripAnsi from "strip-ansi";
import { it, expect, describe } from "vite-plus/test";
import { config, fixture, getStdout, createExec, withGeneratedFixture } from "setup";

const ESC = String.fromCharCode(27);
const CURSOR_CODE = new RegExp(`${ESC}\\[(\\?2026[hl]|\\d*A)`);

const files = fixture().packageJson("captured-output").config(config().task("a")).build();
const footerConfigFiles = fixture()
	.packageJson("captured-output-footer")
	.configRaw('import { tasks, configure } from "nadle";\nconfigure({ footer: true });\ntasks.register("a", () => {});\n')
	.build();

const RAW = { stripAnsi: false };
const plainEnv = { NO_COLOR: undefined, TERM: "xterm-256color", COLORTERM: "truecolor", FORCE_COLOR: undefined };

describe("captured (non-TTY) output", () => {
	it("never paints footer frames when the config enables the footer", () =>
		withGeneratedFixture({
			files: footerConfigFiles,
			testFn: async ({ cwd }) => {
				const exec = createExec({ cwd, autoDisabledSummary: false, env: { ...plainEnv, FORCE_COLOR: "1" } });
				const stdout = await getStdout(exec`a`, RAW);

				expect(stdout).toContain("DONE");
				expect(stdout).not.toMatch(CURSOR_CODE);
			}
		}));

	it("never paints footer frames for an explicit --footer", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				const exec = createExec({ cwd, env: { ...plainEnv, FORCE_COLOR: "1" } });
				const stdout = await getStdout(exec`--footer a`, RAW);

				expect(stdout).toContain("DONE");
				expect(stdout).not.toMatch(CURSOR_CODE);
			}
		}));

	it("emits no color when only COLORTERM and TERM suggest a capable terminal", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				const stdout = await getStdout(createExec({ cwd, env: plainEnv })`a`, RAW);

				expect(stdout).toContain("RUN SUCCESSFUL");
				expect(stdout).toBe(stripAnsi(stdout));
			}
		}));

	it("keeps color in a CI log", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				const stdout = await getStdout(createExec({ cwd, env: { ...plainEnv, CI: "true" } })`a`, RAW);

				expect(stdout).not.toBe(stripAnsi(stdout));
			}
		}));

	it("keeps a CI log plain when NO_COLOR is set", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				const stdout = await getStdout(createExec({ cwd, env: { ...plainEnv, CI: "true", NO_COLOR: "1" } })`a`, RAW);

				expect(stdout).toBe(stripAnsi(stdout));
			}
		}));

	it("keeps color when FORCE_COLOR is set explicitly", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				const stdout = await getStdout(createExec({ cwd, env: { ...plainEnv, FORCE_COLOR: "1" } })`a`, RAW);

				expect(stdout).not.toBe(stripAnsi(stdout));
			}
		}));

	it("keeps the agent reporter ANSI-free under --why, even with FORCE_COLOR", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				const exec = createExec({ cwd, env: { ...plainEnv, FORCE_COLOR: "1" } });
				const stdout = await getStdout(exec`--reporter=agent --why a`, RAW);

				expect(stdout).toContain("why a:");
				expect(stdout).toBe(stripAnsi(stdout));
			}
		}));

	it("keeps worker-thread output plain in a pipe", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				const stdout = await getStdout(createExec({ cwd, env: plainEnv })`--max-workers 2 --why a`, RAW);

				expect(stdout).toContain("why a:");
				expect(stdout).toBe(stripAnsi(stdout));
			}
		}));
});
