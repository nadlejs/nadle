import Path from "node:path";

import { execa } from "execa";
import { it, expect, describe } from "vite-plus/test";
import { settle, config, cliPath, fixture, getStdout, withGeneratedFixture } from "setup";

const packageJson = (name: string) => JSON.stringify({ name, private: true, version: "1.0.0" });

const bunWorkspace = fixture()
	.packageJson("bun-workspace", { workspaces: ["packages/*"] })
	.file("bun.lock", "{}")
	.file("packages/app/package.json", packageJson("app"))
	.config(config().task("build"))
	.build();

describe.concurrent("environment fit", () => {
	it("resolves bun workspaces", () =>
		withGeneratedFixture({
			files: bunWorkspace,
			testFn: async ({ exec }) => {
				expect(await getStdout(exec`--list-workspaces`)).toContain("packages:app");
				expect(await getStdout(exec`--doctor`)).toContain("bun package manager, 1 workspace(s)");
			}
		}));

	it("names the cause when the project cannot be resolved", () =>
		withGeneratedFixture({
			files: { ...fixture().config(config().task("build")).build(), "package.json": "{ not json" },
			testFn: async ({ exec }) => {
				const { stdout, stderr, exitCode } = await settle(exec`build`);

				expect(exitCode).toBe(1);
				expect(stdout + stderr).toContain("Failed to read JSON");
			}
		}));

	it("explains that CommonJS configs are not supported", () =>
		withGeneratedFixture({
			files: {
				...fixture().packageJson("cjs", { type: "commonjs" }).build(),
				"nadle.config.js": 'const { tasks } = require("nadle");\ntasks.register("hello", () => {});\n'
			},
			testFn: async ({ exec }) => {
				const { stdout, stderr, exitCode } = await settle(exec`hello`);

				expect(exitCode).not.toBe(0);
				expect(stdout + stderr).toContain("ESM");
				expect(stdout + stderr).toContain("nadle.config.mjs");
			}
		}));

	it("explains that a Node version below the floor cannot run Nadle", () =>
		withGeneratedFixture({
			files: { "old-node.cjs": "Object.defineProperty(process, 'versions', { value: { ...process.versions, node: '18.20.4' } });" },
			testFn: async ({ cwd }) => {
				const result = await execa("node", ["--require", Path.join(cwd, "old-node.cjs"), cliPath, "--version"], { cwd, reject: false });

				expect(result.exitCode).toBe(1);
				expect(result.stderr).toBe("nadle needs Node.js 22 or newer, found 18.20.4.");
			}
		}));
});
