import { CacheMissReason } from "../models/cache/cache-miss-reason.js";
import { type CacheValidationResult } from "../caching/cache-validator.js";

/** Cache validation outcome of a task, reported to the main thread for the `--json` run result. */
export interface CacheVerdict {
	readonly reasons: readonly string[];
	readonly verdict: CacheValidationResult["result"];
}

export function toCacheVerdict(result: CacheValidationResult): CacheVerdict {
	const reasons = result.result === "cache-miss" ? result.reasons.map((reason) => CacheMissReason.toString(reason)) : [];

	return { reasons, verdict: result.result };
}
