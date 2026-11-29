import Path from "node:path";

import { it, describe } from "vite-plus/test";
import { exec, expectPass, createExec, fixturesDir } from "setup";

describe("--config-key", () => {
	it("should use the specified config key and show correct config", async () => {
		await expectPass(exec`--show-config --config-key project`);
	});

	it("should work with nested key", async () => {
		const exec = createExec({ cwd: Path.join(fixturesDir, "pnpm-workspaces") });
		// Spawn together, assert in order: five serial CLI starts overran the timeout under load.
		const runs = [
			exec`--show-config --config-key project.rootWorkspace.absolutePath`,
			exec`--show-config --config-key project.workspaces[1]`,
			exec`--show-config --config-key project.workspaces[1].id`,
			exec`--show-config --config-key project.workspaces.1.id`,
			exec`build --show-config --config-key tasks[0].taskId`
		];

		for (const run of runs) {
			await expectPass(run);
		}
	});

	it("should have no effect if not specified any value", async () => {
		await expectPass(exec`--show-config --config-key`);
	});

	it("should print undefined if config key does not exist", async () => {
		await expectPass(exec`--show-config --config-key notFound`);
	});
});
