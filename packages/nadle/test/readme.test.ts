import Path from "node:path";
import Fs from "node:fs/promises";

import { it, expect, describe } from "vite-plus/test";
import { fixture, getStdout, withGeneratedFixture } from "setup";

const repoRoot = Path.resolve(import.meta.dirname, "..", "..", "..");
const READMES = ["README.md", Path.join("packages", "nadle", "README.md")];

async function firstTypeScriptBlock(readme: string): Promise<string> {
	const content = await Fs.readFile(Path.join(repoRoot, readme), "utf8");
	const match = /```ts\r?\n([\s\S]*?)\r?\n```/.exec(content);

	if (!match?.[1]) {
		throw new Error(`No ts code block found in ${readme}`);
	}

	return match[1];
}

describe.each(READMES)("%s quick start", (readme) => {
	it("runs the first example and exits 0", async () => {
		const files = fixture()
			.packageJson("readme-quick-start")
			.configRaw(await firstTypeScriptBlock(readme))
			.build();

		await withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				await expect(getStdout(exec`greet`)).resolves.toRunInOrder(["hello", "goodbye"], "greet");
			}
		});
	});
});
