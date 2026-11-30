import stripAnsi from "strip-ansi";
import { it, expect, describe } from "vite-plus/test";
import { config, settle, fixture, withGeneratedFixture } from "setup";

interface ErrorRecord {
	hint: string;
	code: string;
	status: string;
	errorType: string;
	errorCode: number;
	suggestions?: string[];
	context: Record<string, unknown>;
}

/** The structured record is the one JSON line on stderr; human text surrounds it. */
function lastRecord(stderr: string): ErrorRecord {
	const line = stripAnsi(stderr)
		.split("\n")
		.find((candidate) => candidate.startsWith("{"));

	return JSON.parse(line ?? "{}") as ErrorRecord;
}

const files = fixture()
	.packageJson("error-record-hints")
	.config(config().task("build").task("boom", `async () => { throw new Error("boom"); }`))
	.build();

/** Run with a flag set, expecting a failure whose stderr carries the record. */
async function failWith(args: string): Promise<ErrorRecord> {
	let record: ErrorRecord | undefined;

	await withGeneratedFixture({
		files,
		testFn: async ({ exec }) => {
			record = lastRecord((await settle(exec`${args}`)).stderr);
		}
	});

	return record as unknown as ErrorRecord;
}

describe("structured error record: status, code, hint and context", () => {
	it("covers an unknown flag with the flag, its suggestion and a runnable hint", async () => {
		const record = await failWith("build --no-chache --json");

		expect(record).toMatchObject({
			errorCode: 1,
			status: "error",
			hint: "nadle --help",
			code: "UNKNOWN_OPTION",
			suggestions: ["--no-cache"],
			context: { field: "--no-chache", observed: "--no-chache" }
		});
	});

	it("covers an invalid choice with the allowed values", async () => {
		const record = await failWith("build --log-level loud --reporter agent");

		expect(record).toMatchObject({
			code: "VALIDATION_ERROR",
			context: { observed: "loud", field: "--log-level", allowed: ["error", "log", "info", "debug"] }
		});
	});

	it("covers an invalid number with the accepted form", async () => {
		const record = await failWith("build --max-workers abc --json");

		expect(record).toMatchObject({ code: "VALIDATION_ERROR", context: { observed: "abc", field: "--max-workers" } });
		expect(typeof record.context.expected).toBe("string");
	});

	it("covers a flag given without its value", async () => {
		const record = await failWith("build --json --log-level");

		expect(record).toMatchObject({ hint: "nadle --help", code: "VALIDATION_ERROR", context: { observed: "", field: "--log-level" } });
	});

	it("names the unresolved task and points at the task list", async () => {
		const record = await failWith("zzzzzz --json");

		expect(record).toMatchObject({
			errorCode: 3,
			status: "error",
			code: "NOT_FOUND",
			hint: "nadle --list",
			errorType: "TaskNotFoundError",
			context: { field: "task", observed: "zzzzzz" }
		});
	});

	it("points a failed task at its own re-run with stack traces", async () => {
		const record = await failWith("boom --json");

		expect(record).toMatchObject({
			code: "TASK_FAILED",
			context: { task: "boom" },
			hint: "nadle boom --stacktrace"
		});
	});

	it("emits no record for a parse failure without machine output", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stderr, exitCode } = await settle(exec`build --no-chache`);

				expect(exitCode).toBe(1);
				expect(stderr.trim().split("\n")).toHaveLength(1);
			}
		}));
});
