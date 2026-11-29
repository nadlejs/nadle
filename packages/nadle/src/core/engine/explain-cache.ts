import c from "tinyrainbow";

import { CacheMissReason } from "../models/cache/cache-miss-reason.js";
import { type CacheValidationResult } from "../caching/cache-validator.js";
import { type TaskConfiguration } from "../interfaces/task-configuration.js";

interface ExplainParams {
	label: string;
	config: TaskConfiguration;
	result: CacheValidationResult;
	/** Direct dependencies whose output fingerprints are part of the task's cache key. */
	dependencyFingerprints: Record<string, string>;
}

/**
 * Human-readable explanation of a task's cache outcome, emitted under `--why`.
 * Hit cases say so; a cache miss lists what changed (file/options/config) using
 * the reasons already computed by CacheValidator.
 */
export function explainCacheOutcome({ label, result, config, dependencyFingerprints }: ExplainParams): string {
	const dependencies = Object.keys(dependencyFingerprints);
	const head = `${c.yellow("why")} ${c.bold(label)}:`;
	const keyNote = dependencies.length > 0 ? ` (key includes outputs of: ${dependencies.join(", ")})` : "";

	switch (result.result) {
		case "not-cacheable":
			return `${head} not cacheable — ${describeNotCacheable(config)}; dependents' keys ignore it`;
		case "cache-disabled":
			return `${head} caching disabled`;
		case "up-to-date":
			return config.outputs === undefined
				? `${head} ${c.green("up-to-date")} — inputs unchanged since it last passed${keyNote}`
				: `${head} ${c.green("up-to-date")} — inputs and outputs unchanged${keyNote}`;
		case "restore-from-cache":
			return `${head} ${c.green("restored from cache")} — inputs match a previous run${keyNote}`;
		case "cache-miss":
			return [
				`${head} ${c.red("cache miss")} — will run because:`,
				...result.reasons.map((reason) => `  - ${CacheMissReason.toString(reason)}`)
			].join("\n");
	}
}

/**
 * Names the specific reason a task is structurally never cached, so `--why` answers the
 * question where it is asked instead of deferring to a separate `--doctor` run.
 */
function describeNotCacheable(config: TaskConfiguration): string {
	if (config.inputs === undefined && config.outputs === undefined) {
		return "declares no inputs or outputs";
	}

	if (config.inputs === undefined) {
		return "declares outputs but no inputs";
	}

	return "declares inputs but no outputs; set cacheVerdict if it produces no files";
}
