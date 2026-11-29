import { exec, getStdout } from "setup";
import { it, expect, describe } from "vite-plus/test";

describe("when not given any tasks", () => {
	it("says why nothing ran instead of reporting a successful run", async () => {
		const stdout = await getStdout(exec``);

		expect(stdout).toContain("No tasks were specified");
		expect(stdout).not.toContain("RUN SUCCESSFUL");
	});
});
