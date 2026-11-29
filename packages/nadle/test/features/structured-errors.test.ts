import Util from "node:util";

import { it, expect, describe } from "vite-plus/test";
import { config, settle, fixture, createExec, withGeneratedFixture } from "setup";

interface ErrorRecord {
	task?: string;
	file?: string;
	line?: number;
	message: string;
	errorType: string;
	errorCode: number;
	suggestions?: string[];
}

/** The structured record is the one stderr line that is a JSON object. */
function readRecord(stderr: string): ErrorRecord {
	const line = stderr.split("\n").find((candidate) => candidate.startsWith("{") && candidate.endsWith("}"));

	if (line === undefined) {
		throw new Error(`No structured error record in stderr:\n${stderr}`);
	}

	return JSON.parse(line) as ErrorRecord;
}

const plain = (text: string) => Util.stripVTControlCharacters(text) === text;
const colored = (cwd: string) => createExec({ cwd, env: { FORCE_COLOR: "1" } });

const project = fixture()
	.packageJson("structured-errors")
	.config(
		config()
			.task("test")
			.task("fast")
			.task("lint")
			.taskWithConfig("build", { dependsOn: ["test", "ghost"] })
	)
	.build();

describe.concurrent("structured errors", () => {
	for (const flag of ["--json", "--reporter agent"]) {
		it(`gives an unknown task one ANSI-free record under ${flag}`, () =>
			withGeneratedFixture({
				files: project,
				testFn: async ({ cwd }) => {
					const result = await settle(colored(cwd)`zzzzzzzz ${flag}`);
					const record = readRecord(result.stderr);

					expect(result.exitCode).toBe(3);
					expect(record.errorType).toBe("TaskNotFoundError");
					expect(record.errorCode).toBe(3);
					expect(plain(record.message)).toBe(true);
					expect(record.message).toContain("zzzzzzzz");
					// Far from every name: list what exists instead.
					expect(record.suggestions).toEqual(expect.arrayContaining(["build", "test", "fast", "lint"]));
					expect(result.stderr).toContain("Available tasks");
				}
			}));
	}

	it("names the depending task and skips unrelated suggestions for a missing dependency", () =>
		withGeneratedFixture({
			files: project,
			testFn: async ({ cwd }) => {
				const result = await settle(colored(cwd)`build --json`);
				const record = readRecord(result.stderr);

				expect(result.exitCode).toBe(3);
				expect(record.task).toBe("build");
				expect(plain(record.message)).toBe(true);
				expect(record.message).toContain("ghost");
				expect(result.stderr).not.toContain("Did you mean");
				expect(record.suggestions).toEqual(expect.arrayContaining(["build", "test"]));
			}
		}));

	it("adds a structured record for a failing task under --json", () =>
		withGeneratedFixture({
			files: fixture().packageJson("structured-errors-fail").config(config().task("boom", 'async () => { throw new Error("bad"); }')).build(),
			testFn: async ({ cwd }) => {
				const record = readRecord((await settle(colored(cwd)`boom --json`)).stderr);

				expect(record.errorType).toBe("TaskExecutionError");
				expect(record.task).toBe("boom");
			}
		}));

	it("locates a config runtime error from the stack", () =>
		withGeneratedFixture({
			files: fixture()
				.packageJson("structured-errors-config")
				.configRaw(['import { tasks } from "nadle";', "", "function load() {", '\tthrow new Error("kaboom");', "}", "", "load();"].join("\n"))
				.build(),
			testFn: async ({ cwd }) => {
				const result = await settle(colored(cwd)`--list --json`);
				const record = readRecord(result.stderr);

				expect(result.exitCode).toBe(2);
				expect(record.errorType).toBe("ConfigurationError");
				expect(record.file).toMatch(/nadle\.config\.ts$/);
				expect(record.line).toBe(4);
				expect(plain(record.message)).toBe(true);
				expect(record.message).toContain("line 4");
				expect(result.stderr).toContain("line 4");
			}
		}));
});
