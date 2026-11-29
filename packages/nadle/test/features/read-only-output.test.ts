import { it, expect, describe } from "vite-plus/test";
import { exec, settle, fixture, getStdout, readConfig, withGeneratedFixture } from "setup";

const files = fixture()
	.packageJson("read-only-output")
	.configRaw(await readConfig("depends-on.ts"))
	.build();

describe("read-only commands", () => {
	const cases: [string, (run: typeof exec) => ReturnType<typeof exec>][] = [
		["--list", (run) => run`--list`],
		["--list-workspaces", (run) => run`--list-workspaces`],
		["--dry-run", (run) => run`build --dry-run`],
		["--graph", (run) => run`build --graph`],
		["--explain", (run) => run`build --explain build`]
	];

	it.each(cases)("%s prints no run summary", (_name, invoke) =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const stdout = await getStdout(invoke(exec));

				expect(stdout).not.toContain("RUN SUCCESSFUL");
				expect(stdout).not.toMatch(/tasks? executed/);
			}
		})
	);

	it("still prints the run summary for a real run", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				expect(await getStdout(exec`build`)).toContain("RUN SUCCESSFUL");
			}
		}));
});

describe("--json on a command without a JSON document", () => {
	it("warns on stderr that it does not apply and keeps the exit code", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stderr, exitCode } = await settle(exec`--clean-cache --json`);

				expect(exitCode).toBe(0);
				expect(stderr).toContain("--json");
				expect(stderr).toContain("task runs");
			}
		}));

	it("stays quiet for a read command", async () => {
		const { stderr } = await settle(exec`--list --json`);

		expect(stderr).not.toContain("--json");
	});
});

describe("--help", () => {
	it("shows plain-text defaults and no unnamed option group", async () => {
		const stdout = await getStdout(exec`--help`);

		expect(stdout).not.toMatch(/availableParallelism|isCI|isTTY/);
		expect(stdout).not.toMatch(/^Options:/m);
		expect(stdout).toContain("--graph");
		expect(stdout).toContain("--reporter");
	});
});
