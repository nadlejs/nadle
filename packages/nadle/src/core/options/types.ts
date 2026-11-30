import { type Project } from "@nadle/project-resolver";

import { type SupportLogLevel } from "../utilities/consola.js";
import { type ResolvedTask } from "../interfaces/resolved-task.js";

/**
 * Base options for Nadle configuration.
 */
export interface NadleBaseOptions {
	/** Enable or disable caching. */
	readonly cache?: boolean;
	/** Directory to store cache files. */
	readonly cacheDir?: string;

	/** Show footer in output. */
	readonly footer?: boolean;
	/** Output reporter to use: a built-in (`default`/`agent`) or a plugin-registered reporter name. */
	readonly reporter?: string;
	/** Enable or disable parallel task execution. */
	readonly parallel?: boolean;
	/** Maximum number of cache entries to keep per task. Oldest are evicted when exceeded. */
	readonly maxCacheEntries?: number;
	/** Log level for reporting. */
	readonly logLevel?: SupportLogLevel;
	/** Minimum number of worker threads (number or string, e.g., "50%"). */
	readonly minWorkers?: number | string;
	/** Maximum number of worker threads (number or string, e.g., "100%"). */
	readonly maxWorkers?: number | string;
	/** Enable or disable implicit workspace task dependencies. */
	readonly implicitDependencies?: boolean;
}

/**
 * CLI options for Nadle, extending base options.
 */
export interface NadleCLIOptions extends NadleBaseOptions {
	/** List of tasks to execute. */
	readonly tasks: string[];
	/** List of tasks to exclude from execution. */
	readonly excludedTasks?: string[];
	/** Arguments after `--` on the command line, passed through to requested tasks. */
	readonly passthroughArgs?: string[];

	/** List all available tasks. */
	readonly list: boolean;
	/** List all workspaces. */
	readonly listWorkspaces: boolean;

	/** Explain each task's cache outcome (hit/miss and, on a miss, what changed). */
	readonly why?: boolean;
	/** Run only the requested tasks affected by changes since the given git ref. */
	readonly since?: string;
	/** Print the shipped agent guide or one of its topics instead of executing; empty lists the topics. */
	readonly guide?: string;
	/** Perform a dry run without executing tasks. */
	readonly dryRun: boolean;
	/** Re-run the requested tasks whenever their declared inputs change. */
	readonly watch?: boolean;
	/** Explain why a task runs, what depends on it, and its declared inputs, instead of executing. */
	readonly explain?: string;
	/** Show summary after execution (task durations, critical path, cache-miss hotspots). */
	readonly summary?: boolean;
	/** Keep admitting tasks whose dependencies succeeded after another task fails. */
	readonly continue?: boolean;
	/** Search the guide topics and flags for a word instead of executing. */
	readonly guideSearch?: string;
	/** Fail on a task or workspace name that needs correcting instead of autocorrecting it. */
	readonly strictNames?: boolean;
	/** With `since`, also select the workspaces that depend, transitively, on a changed workspace. */
	readonly sinceDependents?: boolean;
	/** Print the task dependency graph instead of executing. "tree" (default) or "mermaid". */
	readonly graph?: "tree" | "mermaid";
	/** How task output lines are shown: "raw" as written, or "prefixed" with the task label. */
	readonly output?: "raw" | "prefixed";

	/** Show stacktrace on errors. */
	readonly stacktrace: boolean;
	/** Clean the cache before running. */
	readonly cleanCache?: boolean;

	/** Path to configuration file. */
	readonly configFile?: string;

	/** Emit machine-readable JSON from read commands and as the result of a task run. */
	readonly json: boolean;
	/** Run health diagnostics instead of executing tasks. */
	readonly doctor: boolean;
	/** Path to a specific resolved configuration value, using dot/bracket notation. */
	readonly configKey?: string;
	/** Show resolved configuration. */
	readonly showConfig: boolean;
	/** Emit a machine-readable JSON description of flags, tasks, and config instead of executing. */
	readonly capabilities: boolean;
}

/**
 * File-based options for Nadle configuration.
 */
export interface NadleFileOptions extends Partial<NadleBaseOptions> {
	/** Task alias configuration. */
	readonly alias?: AliasOption;
}

/**
 * Alias configuration for tasks.
 * Can be a record of alias mappings or a function returning an alias for a workspace path.
 */
export type AliasOption = Record<string, string> | ((workspacePath: string) => string | undefined);

/**
 * Fully resolved Nadle options, including required fields and project reference.
 */
export interface NadleResolvedOptions extends Required<
	Omit<
		NadleCLIOptions,
		"maxWorkers" | "minWorkers" | "configKey" | "configFile" | "tasks" | "excludedTasks" | "graph" | "explain" | "since" | "guide" | "guideSearch"
	>
> {
	/** Project information. */
	readonly project: Project;

	/** Task graph output format, when --graph was requested. */
	readonly graph?: "tree" | "mermaid";

	/** Task name to explain, when --explain was requested. */
	readonly explain?: string;

	/** Git ref to diff against for affected-only execution, when --since was requested. */
	readonly since?: string;

	/** Minimum number of worker threads (resolved as number). */
	readonly minWorkers: number;
	/** Maximum number of worker threads (resolved as number). */
	readonly maxWorkers: number;

	/** Path to a specific resolved configuration value, using dot/bracket notation. */
	readonly configKey?: string;

	/** List of tasks to execute after resolution and auto-correction. */
	readonly tasks: ResolvedTask[];
	/** List of tasks to exclude from execution after resolution and auto-correction. */
	readonly excludedTasks: ResolvedTask[];
}
