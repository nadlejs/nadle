import { tasks, Inputs } from "nadle";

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

tasks.register("many", {
	run: () => {},
	cacheVerdict: true,
	inputs: [Inputs.dirs("many")]
});
