import Path from "node:path";
import Fs from "node:fs/promises";

import { tasks, Inputs, Outputs } from "nadle";

tasks.register("gen-file", {
	inputs: [Inputs.files("input.txt")],
	outputs: [Outputs.files("out/result.txt")],
	run: async ({ context }) => {
		const target = Path.join(context.workingDir, "out", "result.txt");
		await Fs.mkdir(Path.dirname(target), { recursive: true });
		await Fs.writeFile(target, "generated");
	}
});

tasks.register("gen-dir", {
	outputs: [Outputs.dirs("build")],
	inputs: [Inputs.files("input.txt")],
	run: async ({ context }) => {
		const target = Path.join(context.workingDir, "build", "result.txt");
		await Fs.mkdir(Path.dirname(target), { recursive: true });
		await Fs.writeFile(target, "generated");
	}
});
