import stripAnsi from "strip-ansi";
import { isWindows } from "std-env";
import { it, expect, describe } from "vite-plus/test";
import { config, settle, fixture, poolWorkers, withFixture, withGeneratedFixture } from "setup";

interface RunResultTask {
	id: string;
	status: string;
	durationMs: number | null;
	error?: { message: string };
	cache: { verdict: string; reasons: string[] } | null;
}

const parse = (stdout: string) =>
	JSON.parse(stdout) as {
		success: boolean;
		exitCode: number;
		durationMs: number;
		tasks: RunResultTask[];
		totals: Record<string, number>;
		summary?: { hotspots: unknown[]; criticalPath: unknown };
	};

const files = fixture()
	.packageJson("run-result-json")
	.config(
		config()
			.task("a")
			.task("b")
			.taskWithConfig("c", { dependsOn: ["a", "b"] })
	)
	.build();

describe("--json on a run", () => {
	it("writes exactly one JSON document to stdout and keeps human output off it", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stdout, stderr, exitCode } = await settle(exec`c --json`);
				const result = parse(stdout);

				expect(exitCode).toBe(0);
				expect(result.success).toBe(true);
				expect(result.exitCode).toBe(0);
				expect(Object.fromEntries(result.tasks.map(({ id, status }) => [id, status]))).toEqual({
					"root:a": "executed",
					"root:b": "executed",
					"root:c": "executed"
				});
				expect(result.totals).toMatchObject({
					failed: 0,
					executed: 3,
					scheduled: 3
				});
				expect(result.tasks.find(({ id }) => id === "root:a")?.cache).toEqual({
					reasons: [],
					verdict: "not-cacheable"
				});
				expect(typeof result.tasks[0].durationMs).toBe("number");
				expect(stdout).not.toContain("DONE");
				expect(stderr).toContain("DONE");
				expect(stderr).not.toContain("only applies to");
			}
		}));

	it("reports the same result through worker threads", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stdout } = await settle(exec`c --json ${poolWorkers()}`);

				expect(parse(stdout).tasks.map(({ status }) => status)).toEqual(["executed", "executed", "executed"]);
			}
		}));

	it("marks a failure, its error, the blocked dependents and keeps exit code 1", () =>
		withGeneratedFixture({
			files: fixture()
				.packageJson("run-result-json-fail")
				.config(
					config()
						.task("boom", '() => { throw new Error("kaboom"); }')
						.taskWithConfig("after", { dependsOn: ["boom"] })
				)
				.build(),
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`after --json`);
				const result = parse(stdout);
				const [boom, after] = ["root:boom", "root:after"].map((id) => result.tasks.find((task) => task.id === id)!);

				expect(exitCode).toBe(1);
				expect(result.success).toBe(false);
				expect(result.exitCode).toBe(1);
				expect(boom).toMatchObject({ id: "root:boom", status: "failed" });
				expect(boom.error?.message).toContain("kaboom");
				expect(after.status).toBe("blocked");
				expect(result.totals).toMatchObject({ failed: 1, blocked: 1 });
			}
		}));

	it("includes the summary data under --summary", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stdout } = await settle(exec`c --json --summary`);
				const { summary } = parse(stdout);

				expect(summary?.criticalPath).not.toBeNull();
				expect(Array.isArray(summary?.hotspots)).toBe(true);
			}
		}));

	it.skipIf(isWindows)("reports cache verdicts and reasons, and sends --why to stderr", () =>
		withFixture({
			copyAll: true,
			fixtureDir: "caching",
			testFn: async ({ exec }) => {
				const first = await settle(exec`bundle-resources --json --why`);
				const [firstTask] = parse(first.stdout).tasks.filter(({ id }) => id.endsWith("bundle-resources"));

				expect(firstTask.status).toBe("executed");
				expect(firstTask.cache?.verdict).toBe("cache-miss");
				expect(firstTask.cache?.reasons.length).toBeGreaterThan(0);
				expect(stripAnsi(first.stderr)).toContain("why bundle-resources");

				const second = await settle(exec`bundle-resources --json`);
				const [secondTask] = parse(second.stdout).tasks.filter(({ id }) => id.endsWith("bundle-resources"));

				expect(secondTask).toMatchObject({
					durationMs: null,
					status: "up-to-date",
					cache: { reasons: [], verdict: "up-to-date" }
				});
			}
		})
	);
});
