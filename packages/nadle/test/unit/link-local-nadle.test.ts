import Fs from "node:fs/promises";

import { it, expect, describe } from "vite-plus/test";
import { tempDir, randomHash, linkLocalNadle } from "setup";

describe("linkLocalNadle", () => {
	it("tolerates many callers linking the same directory at once", async () => {
		const dir = `${tempDir}/${randomHash()}`;

		await Fs.mkdir(dir, { recursive: true });

		try {
			await Promise.all(Array.from({ length: 20 }, () => linkLocalNadle(dir)));

			await expect(Fs.lstat(`${dir}/node_modules/nadle`)).resolves.toBeDefined();
		} finally {
			await Fs.rm(dir, { force: true, recursive: true });
		}
	});
});
