import Path from "node:path";
import Fs from "node:fs/promises";

import fg from "fast-glob";

import { MaybeArray } from "../utilities/maybe-array.js";
import { type TaskConfiguration } from "../interfaces/task-configuration.js";

/** Warnings about declared inputs that cannot do what the author likely meant. */
export async function checkInputs(label: string, config: TaskConfiguration, workingDir: string): Promise<string[]> {
	if (config.inputs === undefined) {
		return [];
	}

	const declarations = MaybeArray.toArray(config.inputs);

	if (declarations.length === 0 && config.cacheVerdict) {
		return [
			`Task ${label} sets cacheVerdict with an empty inputs list, so its verdict never invalidates and it is always up to date after the first run.`
		];
	}

	const warnings: string[] = [];

	for (const declaration of declarations) {
		const staticFiles = declaration.type === "file" ? declaration.patterns.filter((p) => !p.startsWith("!") && !fg.isDynamicPattern(p)) : [];

		for (const pattern of staticFiles) {
			const resolved = Path.resolve(workingDir, pattern);

			if (!(await exists(resolved))) {
				warnings.push(
					`Task ${label} declares input file "${pattern}" which does not exist (resolved to ${resolved} from working directory ${workingDir}); it is fingerprinted as absent.`
				);
			}
		}
	}

	return warnings;
}

async function exists(path: string): Promise<boolean> {
	try {
		await Fs.access(path);

		return true;
	} catch {
		return false;
	}
}
