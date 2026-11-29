import Fs from "node:fs/promises";
import Path from "node:path";

import { it, expect, describe } from "vite-plus/test";
import { fixture, getStdout, createExec, withGeneratedFixture } from "setup";

const config = `import { tasks, ExecTask } from "nadle";

tasks.register("root-tool", { run: ExecTask, options: { command: "root-local-tool" } });
tasks.register("workspace-tool", {
	run: ExecTask,
	workingDir: "packages/app",
	options: { command: "app-local-tool" }
});
`;

const files = fixture()
	.packageJson("exec-local-bin")
	.file("pnpm-workspace.yaml", "packages:\n  - packages/*\n")
	.file("packages/app/package.json", JSON.stringify({ name: "app", private: true }))
	.configRaw(config)
	.build();

// Package managers put relative and local .bin entries on PATH; drop them so only nadle can add them.
const PATH = (process.env.PATH ?? "")
	.split(Path.delimiter)
	.filter((entry) => Path.isAbsolute(entry) && !entry.includes("node_modules"))
	.join(Path.delimiter);

async function installTool(binDir: string, name: string, message: string) {
	await Fs.mkdir(binDir, { recursive: true });
	await Fs.writeFile(Path.join(binDir, name), `#!/bin/sh\necho ${message}\n`);
	await Fs.writeFile(Path.join(binDir, `${name}.cmd`), `@echo ${message}\r\n`);
	await Fs.chmod(Path.join(binDir, name), 0o755);
}

describe("execTask local binaries", () => {
	it("finds tools in the project root node_modules/.bin", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				await installTool(Path.join(cwd, "node_modules", ".bin"), "root-local-tool", "ROOT_TOOL_OK");

				expect(await getStdout(createExec({ cwd, env: { PATH } })`root-tool`)).toContain("ROOT_TOOL_OK");
			}
		}));

	it("finds tools in the workspace node_modules/.bin", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ cwd }) => {
				await installTool(Path.join(cwd, "packages", "app", "node_modules", ".bin"), "app-local-tool", "APP_TOOL_OK");

				expect(await getStdout(createExec({ cwd, env: { PATH } })`workspace-tool`)).toContain("APP_TOOL_OK");
			}
		}));
});
