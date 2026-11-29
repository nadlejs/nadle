import { type RunnerContext } from "./task.js";
import { type Awaitable } from "../utilities/index.js";
import { type MaybeArray } from "../utilities/maybe-array.js";
import type { Declaration } from "../models/cache/declaration.js";

/**
 * Configuration for a Nadle task.
 */
export interface TaskConfiguration<Options = unknown> {
	/**
	 * The group name to which this task belongs.
	 */
	group?: string;

	/**
	 * The description of the task.
	 */
	description?: string;

	/**
	 * Predicate deciding whether this task's body runs. Evaluated at execution
	 * time, before cache validation, so it may observe what dependencies produced.
	 * A falsey result skips the task; dependents still run.
	 */
	onlyIf?(params: { options: Options; context: RunnerContext }): Awaitable<unknown>;

	/**
	 * A task or a list of tasks that this task depends on.
	 */
	dependsOn?: MaybeArray<string>;

	/**
	 * Set to `false` to drop the edges derived from workspace dependencies into this task, so it
	 * does not wait for the same-named task of the workspaces it depends on. The root task of the
	 * same name still runs after it. Default `true`.
	 */
	implicitDependencies?: boolean;

	/**
	 * Environment variables to set when running the task.
	 */
	env?: TaskEnv;

	/**
	 * Changes the working directory for the task.
	 */
	workingDir?: string;

	/**
	 * Input declaration for the task.
	 * Declare any files, directories or globs that the task reads from.
	 * These are used for cache key generation.
	 */
	inputs?: MaybeArray<Declaration>;

	/**
	 * Output declaration for the task.
	 * Declare any files or directories that the task produces.
	 * These are used for caching, restoring, and cleanup.
	 */
	outputs?: MaybeArray<Declaration>;

	/**
	 * Caches the success verdict of a task that declares `inputs` but produces no
	 * output files, such as a linter or type-checker. While the inputs are unchanged
	 * the task is reported up-to-date instead of running. Only success is cached: a
	 * failing task always re-runs. Setting this asserts the task produces no artifact
	 * any other task consumes. Ignored when `outputs` are declared.
	 */
	cacheVerdict?: boolean;

	/**
	 * Maximum number of cache entries to keep for this task.
	 * When exceeded, the oldest entries are evicted.
	 * Overrides the global `maxCacheEntries` setting.
	 */
	maxCacheEntries?: number;

	/**
	 * Maximum time in milliseconds a single execution attempt may take.
	 * An attempt that does not settle in time fails with a timeout error
	 * (eligible for retry). Must be a positive integer.
	 */
	timeout?: number;

	/**
	 * Number of additional attempts after the first failure (default `0`).
	 * The task runs up to `1 + retries` attempts and fails only if all fail.
	 * Must be a non-negative integer.
	 */
	retries?: number;
}

/**
 * Environment variables for a task.
 */
export type TaskEnv = Record<string, string | number | boolean>;
