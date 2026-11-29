import { tasks, Inputs, Outputs } from "nadle";

tasks.register("files", {
	run: () => {},
	cacheVerdict: true,
	inputs: [Inputs.files("vendor/**/*.txt", "!vendor/node_modules/**")]
});

tasks.register("dirs", {
	run: () => {},
	cacheVerdict: true,
	inputs: [Inputs.dirs("src", "!src/node_modules/**")]
});

tasks.register("invalid", {
	run: () => {},
	outputs: [Outputs.dirs("dist")],
	inputs: [{ dir: "src" } as never]
});

tasks.register("many", {
	run: () => {},
	cacheVerdict: true,
	inputs: [Inputs.dirs("many")]
});
