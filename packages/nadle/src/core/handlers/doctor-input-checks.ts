import Path from "node:path";
import Fs from "node:fs/promises";

import fg from "fast-glob";

import { MaybeArray } from "../utilities/maybe-array.js";
import { type TaskConfiguration } from "../interfaces/task-configuration.js";

export interface MissingInput {
	readonly pattern: string;
	readonly resolved: string;
}

/** Warnings about declared inputs that cannot do what the author likely meant. */
export async function checkInputs(label: string, config: TaskConfiguration): Promise<string[]> {
	if (config.inputs === undefined) {
		return [];
	}

	const declarations = MaybeArray.toArray(config.inputs);

	if (declarations.length === 0 && config.cacheVerdict) {
		return [
			`Task ${label} sets cacheVerdict with an empty inputs list, so its verdict never invalidates and it is always up to date after the first run.`
		];
	}

	return [];
}

/** Statically declared input files that are absent on disk, with their path resolved against the working directory. */
export async function findMissingInputs(config: TaskConfiguration, workingDir: string): Promise<MissingInput[]> {
	const missing: MissingInput[] = [];

	for (const declaration of config.inputs === undefined ? [] : MaybeArray.toArray(config.inputs)) {
		const staticFiles = declaration.type === "file" ? declaration.patterns.filter((p) => !p.startsWith("!") && !fg.isDynamicPattern(p)) : [];

		for (const pattern of staticFiles) {
			const resolved = Path.resolve(workingDir, pattern);

			if (!(await exists(resolved))) {
				missing.push({ pattern, resolved });
			}
		}
	}

	return missing;
}

async function exists(path: string): Promise<boolean> {
	try {
		await Fs.access(path);

		return true;
	} catch {
		return false;
	}
}
