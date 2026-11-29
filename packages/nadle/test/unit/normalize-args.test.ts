import { it, expect, describe } from "vite-plus/test";
import { normalizeArgs } from "src/builtin-tasks/run-command.js";

describe.concurrent("normalizeArgs", () => {
	it("returns an empty array for undefined", async () => {
		expect(await normalizeArgs(undefined)).toEqual([]);
	});

	it("splits a string into arguments", async () => {
		expect(await normalizeArgs("run --filter web")).toEqual(["run", "--filter", "web"]);
	});

	it("keeps escaped spaces together", async () => {
		expect(await normalizeArgs(`run a\\ b`)).toEqual(["run", "a b"]);
	});

	it("returns a copy of an array as-is", async () => {
		expect(await normalizeArgs(["a b", "c"])).toEqual(["a b", "c"]);
	});
});
