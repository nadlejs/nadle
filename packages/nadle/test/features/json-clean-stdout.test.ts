import { it, expect, describe } from "vite-plus/test";
import { settle, workspaceFixture, withGeneratedFixture } from "setup";

const tasksConfig = [
	'tasks.register("lint", { run: () => {}, inputs: [Inputs.dirs("src")] });',
	'tasks.register("build", { run: () => {}, dependsOn: ["lint"], description: "Build it" });',
	""
];
const configFor = (reporter?: string) =>
	['import { tasks, Inputs, configure } from "nadle";', ...(reporter ? [`configure({ reporter: "${reporter}" });`] : []), ...tasksConfig].join("\n");

const reporters: [string, string | undefined, string][] = [
	["default", undefined, ""],
	["default via --reporter", undefined, "--reporter default"],
	["agent via config", "agent", ""],
	["agent via --reporter", undefined, "--reporter agent"]
];

const modes = [
	"--list --json",
	"--list-workspaces --json",
	"build --dry-run --json",
	"build --graph --json",
	"build --explain lint --json",
	"--doctor --json",
	"--capabilities --json",
	"--show-config --json",
	"--guide --json",
	"--guide-search cache --json",
	"build --json"
];

describe("--json keeps stdout a single document whatever the reporter", () => {
	describe.each(reporters)("reporter %s", (_name, configReporter, flag) => {
		it.each(modes)("%s", (mode) =>
			withGeneratedFixture({
				files: workspaceFixture({
					root: { rawConfig: configFor(configReporter), extraFiles: { src: { "a.txt": "a" } } }
				}),
				testFn: async ({ exec }) => {
					const { stdout, stderr } = await settle(exec`${`${mode} ${flag}`.trim()}`);

					expect(() => JSON.parse(stdout), `stdout:\n${stdout}\nstderr:\n${stderr}`).not.toThrow();
				}
			})
		);
	});
});
