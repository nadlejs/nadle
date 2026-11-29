import Util from "node:util";

/**
 * Machine-readable representation of an error, emitted on failure when a
 * structured error mode is active (e.g. the agent reporter).
 *
 * @public
 */
export interface StructuredError {
	/** The label of the task the error concerns (the failing task, or the one declaring a missing dependency), when known. */
	readonly task?: string;
	/** The config file the error was raised in, when known. */
	readonly file?: string;
	/** The 1-based line in `file`, when known. */
	readonly line?: number;
	/** The error message without terminal styling. */
	readonly message: string;
	/** The numeric exit code for this failure. */
	readonly errorCode: number;
	/** The error category name (the error's class name). */
	readonly errorType: string;
	/** Close task names, or the available ones when none is close; present for unresolved tasks. */
	readonly suggestions?: readonly string[];
	/** Every failed task with its repro command; present only when more than one task failed. */
	readonly failed?: readonly { readonly task: string; readonly repro: string }[];
}

/**
 * Error class for Nadle with a typed exit code.
 *
 * @public
 */
export class NadleError extends Error {
	/**
	 * The process exit code to use when this error is caught at the top level.
	 */
	public readonly errorCode: number;

	public constructor(message: string, errorCode: number = 1, options?: ErrorOptions) {
		super(message, options);
		this.name = "NadleError";
		this.errorCode = errorCode;
	}

	/**
	 * Produce the machine-readable representation of this error.
	 */
	public toStructured(): StructuredError {
		return { errorType: this.name, errorCode: this.errorCode, message: Util.stripVTControlCharacters(this.message) };
	}
}

/**
 * Thrown when configuration is invalid or cannot be loaded — a missing or
 * malformed config file, invalid options, or invalid task inputs.
 *
 * @public
 */
export class ConfigurationError extends NadleError {
	/** The config file that failed to load, when known. */
	public readonly file?: string;
	/** The 1-based line in {@link ConfigurationError.file}, when known. */
	public readonly line?: number;

	public constructor(message: string, location?: { file?: string; line?: number }) {
		super(message, 2);
		this.name = "ConfigurationError";
		this.file = location?.file;
		this.line = location?.line;
	}

	/**
	 * Produce the machine-readable representation of this error, including the
	 * config file and line when known.
	 */
	public override toStructured(): StructuredError {
		return { ...super.toStructured(), file: this.file, line: this.line };
	}
}

/**
 * Thrown when a requested task cannot be resolved within the project.
 *
 * @public
 */
export class TaskNotFoundError extends NadleError {
	/** The label of the task whose dependency is missing, when the lookup came from a dependency. */
	public readonly task?: string;
	/** Close task names, or the available ones when none is close. */
	public readonly suggestions?: readonly string[];

	public constructor(message: string, details?: { task?: string; suggestions?: readonly string[] }) {
		super(message, 3);
		this.name = "TaskNotFoundError";
		this.task = details?.task;
		this.suggestions = details?.suggestions;
	}

	/**
	 * Produce the machine-readable representation of this error, including the
	 * depending task and the suggested names when known.
	 */
	public override toStructured(): StructuredError {
		return { ...super.toStructured(), task: this.task, suggestions: this.suggestions };
	}
}

/**
 * Thrown when the task graph contains a cyclic dependency.
 *
 * @public
 */
export class CyclicDependencyError extends NadleError {
	public constructor(message: string) {
		super(message, 4);
		this.name = "CyclicDependencyError";
	}
}

/**
 * Thrown when a task fails during execution.
 *
 * @public
 */
export class TaskExecutionError extends NadleError {
	/** The label of the task that failed, when known. */
	public readonly task?: string;

	public constructor(message: string, options?: TaskExecutionErrorOptions) {
		// Keeps the generic exit code 1 — a failing task is the baseline failure
		// mode and changing its exit code would break existing CLI contracts.
		super(message, 1, options);
		this.name = "TaskExecutionError";
		this.task = options?.task;
	}

	/**
	 * Produce the machine-readable representation of this error, including the
	 * failing task's label.
	 */
	public override toStructured(): StructuredError {
		return { ...super.toStructured(), task: this.task };
	}
}

/**
 * Options for constructing a {@link TaskExecutionError}.
 *
 * @public
 */
export interface TaskExecutionErrorOptions extends ErrorOptions {
	/** The label of the task that failed. */
	readonly task?: string;
}
