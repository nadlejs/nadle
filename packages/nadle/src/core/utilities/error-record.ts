import { sanitizeText } from "./sanitize.js";

/**
 * The failing input of an error record; every key is present only when known.
 *
 * @public
 */
export interface ErrorContext {
	/** The task concerned. */
	readonly task?: string;
	/** The config file concerned. */
	readonly file?: string;
	/** The failing input as the caller spelled it: a flag with its dashes, or `task`. */
	readonly field?: string;
	/** The value the caller supplied. */
	readonly observed?: string;
	/** What a free-form value accepts. */
	readonly expected?: string;
	/** Every allowed value of a choice flag. */
	readonly allowed?: readonly string[];
}

const ERROR_CODES: Readonly<Record<string, string>> = {
	NadleError: "NADLE_ERROR",
	TaskNotFoundError: "NOT_FOUND",
	TaskExecutionError: "TASK_FAILED",
	ConfigurationError: "CONFIGURATION_ERROR",
	CyclicDependencyError: "CYCLIC_DEPENDENCY"
};

/** Context values come from the command line or config, so neutralize them like any foreign text. */
export function cleanContext(context: ErrorContext): ErrorContext {
	const entries = Object.entries(context).map(([key, value]) => [
		key,
		Array.isArray(value) ? value.map((item: string) => sanitizeText(item)) : typeof value === "string" ? sanitizeText(value) : value
	]);

	return Object.fromEntries(entries) as ErrorContext;
}

export const HELP_COMMAND = "nadle --help";

/** The stable UPPER_SNAKE name for an error category; anything unknown is unexpected. */
export function errorCodeFor(errorType: string): string {
	return ERROR_CODES[errorType] ?? "UNEXPECTED_ERROR";
}

/** The one command to run next after a failure of this category. */
export function hintFor(errorType: string, task?: string): string {
	if (errorType === "TaskNotFoundError") {
		return "nadle --list";
	}

	if (errorType === "CyclicDependencyError") {
		return "nadle --doctor";
	}

	if (errorType === "TaskExecutionError" && task !== undefined) {
		return `nadle ${task} --stacktrace`;
	}

	return HELP_COMMAND;
}
