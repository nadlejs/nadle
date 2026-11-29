import { it, expect, describe } from "vite-plus/test";
import { fixture, getStdout, withGeneratedFixture } from "setup";

const config = (inputs: string) =>
	['import { tasks, Inputs } from "nadle";', "", `tasks.register("check", { run: () => {}, cacheVerdict: true, inputs: [${inputs}] });`].join("\n");

describe.concurrent("missing declared input file", () => {
	it("is tolerated like an empty glob and fingerprinted as absent", () =>
		withGeneratedFixture({
			files: fixture().packageJson("missing-input").configRaw(config('Inputs.files("absent.txt")')).build(),
			testFn: async ({ exec }) => {
				await expect(getStdout(exec`check`)).resolves.toSettle("check", "done");
				await expect(getStdout(exec`check`)).resolves.toSettle("check", "up-to-date");
			}
		}));

	it("re-runs once the file appears", () =>
		withGeneratedFixture({
			files: fixture().packageJson("missing-input-appears").configRaw(config('Inputs.files("later.txt")')).build(),
			testFn: async ({ cwd, exec }) => {
				const Fs = await import("node:fs/promises");
				const Path = await import("node:path");

				await exec`check`;
				await Fs.writeFile(Path.join(cwd, "later.txt"), "now here");

				await expect(getStdout(exec`check`)).resolves.toSettle("check", "done");
			}
		}));
});
