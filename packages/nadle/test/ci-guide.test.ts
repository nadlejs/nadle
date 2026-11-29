import Path from "node:path";
import Fs from "node:fs/promises";

import { it, expect, describe } from "vite-plus/test";
import { fixture, expectPass, withGeneratedFixture } from "setup";

const guidePath = Path.resolve(import.meta.dirname, "..", "..", "docs", "docs", "guides", "ci.md");

const CACHED_BUILD = `import Fs from "node:fs/promises";
import { tasks, Inputs, Outputs } from "nadle";

tasks.register("build", {
	inputs: [Inputs.files("package.json")],
	outputs: [Outputs.dirs("dist")],
	run: async () => {
		await Fs.mkdir("dist", { recursive: true });
		await Fs.writeFile("dist/out.txt", "built");
	}
});

tasks.register("check", { dependsOn: ["build"] });
`;

async function readWorkflow(): Promise<string> {
	const content = await Fs.readFile(guidePath, "utf8");
	const match = /```yaml\r?\n([\s\S]*?)\r?\n```/.exec(content);

	if (!match?.[1]) {
		throw new Error("No yaml block found in the CI guide");
	}

	return match[1];
}

describe("CI guide", () => {
	it("runs the workflow's nadle command and caches under the documented path", async () => {
		const workflow = await readWorkflow();
		const command = /run: npx nadle (.+)/.exec(workflow)?.[1];
		const cachePath = /path: (node_modules\/\.cache\/nadle)/.exec(workflow)?.[1];

		expect(command).toBeDefined();
		expect(cachePath).toBeDefined();

		await withGeneratedFixture({
			files: fixture().packageJson("ci-guide").configRaw(CACHED_BUILD).build(),
			testFn: async ({ cwd, exec }) => {
				await expectPass(exec`${command}`);

				await expect(Fs.stat(Path.join(cwd, cachePath!))).resolves.toBeDefined();
			}
		});
	});
});
