import { settle, withGeneratedFixture } from "setup";
import { it, expect, describe } from "vite-plus/test";

const HOSTILE = "ok\\u001b[2J\\u001b]0;pwned\\u0007pay\\u202Eusd\\u200b";
const CONFIG = `import { tasks } from "nadle";
const bad = "${HOSTILE}";
tasks.register("a", { group: bad, description: bad, run: () => {} });
tasks.register("b", { dependsOn: ["a"], run: () => { throw new Error(bad); } });
tasks.register("c", { dependsOn: ["a"], run: () => {} });
`;
const files = { "nadle.config.ts": CONFIG, "package.json": JSON.stringify({ type: "module", name: "hostile", nadle: { root: true } }) };

// eslint-disable-next-line no-control-regex
const RAW = /[\u001b\u0007\u202e\u200b]/;
// nadle's own color codes are expected; everything else is not.
// eslint-disable-next-line no-control-regex
const withoutColor = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, "");
const HOSTILE_ARG = "x\u001b[2Jy\u202Ez";

async function runCli(args: string): Promise<{ out: string; exitCode: number | undefined }> {
	let result: { out: string; exitCode: number | undefined } | undefined;

	await withGeneratedFixture({
		files,
		testFn: async ({ exec }) => {
			const { stdout, stderr, exitCode } = await settle(exec`${args}`);
			result = { exitCode, out: stdout + stderr };
		}
	});

	return { ...result!, out: withoutColor(result!.out) };
}

describe.concurrent("control characters in foreign text", () => {
	it.each([
		["--list"],
		["--list --json"],
		["--explain a"],
		["--explain a --json"],
		["--graph c"],
		["--graph c --json"],
		["--dry-run c"],
		["--dry-run c --json"],
		["--doctor"],
		["--doctor --json"],
		["--list-workspaces --json"],
		["--capabilities"],
		["b"],
		["b --json"],
		["b --reporter agent"]
	])("emits no raw escape or direction override for %s", async (args) => {
		const { out } = await runCli(args);

		expect(out).not.toMatch(RAW);
	});

	it("shows description and error text escaped in human output", async () => {
		const list = await runCli("--list");

		expect(list.out).toContain("pay\\u{202E}usd");
		expect(list.out).not.toContain("pwned\u0007");
		expect(list.out).toContain("pay\\u{202E}usd\\u{200B}\n");

		const failure = await runCli("b");

		expect(failure.exitCode).toBe(1);
		expect(failure.out).toContain("pay\\u{202E}usd\\u{200B}");
	});

	it("keeps JSON values as data with JSON escapes only", async () => {
		const { out } = await runCli("--list --json");

		expect(out).toContain("\\u202e");
		expect(JSON.parse(out.slice(out.indexOf("[")))[0].description).toContain("\u202e");
	});

	it("neutralizes hostile text echoed from the command line", async () => {
		for (const args of [`'${HOSTILE_ARG}'`, `--explain '${HOSTILE_ARG}'`, `--bogus${HOSTILE_ARG}`, `'${HOSTILE_ARG}' --reporter agent`]) {
			const { out, exitCode } = await runCli(args);

			expect(exitCode).not.toBe(0);
			expect(out).not.toMatch(RAW);
		}
	});
});
