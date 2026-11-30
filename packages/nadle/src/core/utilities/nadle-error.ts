import Util from "node:util";

import { sanitizeText, sanitizeStyled } from "./sanitize.js";
import { hintFor, cleanContext, HELP_COMMAND, errorCodeFor, type ErrorContext } from "./error-record.js";

/**
 * Machine-readable representation of an error, emitted on failure when a
 * structured error mode is active (e.g. the agent reporter).
 *
 * @public
 */
export interface StructuredError {
	/** A stable UPPER_SNAKE name for the failure kind; an alias of `errorType`. */
	readonly code: string;
	/** One command line to run next. */
	readonly hint: string;
	/** The label of the task concerned, when known. */
	readonly task?: string;
	/** The config file the error was raised in, when known. */
	readonly file?: string;
	/** The 1-based line in `file`, when known. */
	readonly line?: number;
	/** Always `"error"`, so a record is recognizable without knowing its other fields. */
	readonly status: "error";
	/** The error message without terminal styling. */
	readonly message: string;
	/** The numeric exit code for this failure. */
	readonly errorCode: number;
	/** The error category name (the error's class name). */
	readonly errorType: string;
	/** The failing input: flag or task, observed value and allowed values; may be empty. */
	readonly context: ErrorContext;
	/** Close task names, or the available ones when none is close. */
	readonly suggestions?: readonly string[];
	/** Every failed task with its repro command; present only when more than one task failed. */
	readonly failed?: readonly { readonly task: string; readonly repro: string }[];
}

/** Structure a non-NadleError failure: generic exit code 1 and the error's class name. */
export function toStructuredError(error: unknown): StructuredError {
	return {
		context: {},
		errorCode: 1,
		status: "error",
		hint: HELP_COMMAND,
		code: "UNEXPECTED_ERROR",
		errorType: error instanceof Error ? error.name : "Error",
		message: Util.stripVTControlCharacters(error instanceof Error ? error.message : String(error))
	};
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
		super(sanitizeStyled(message, { multiline: true }), options);
		this.name = "NadleError";
		this.errorCode = errorCode;
	}

	/**
	 * Produce the machine-readable representation of this error.
	 */
	public toStructured(): StructuredError {
		return {
			context: {},
			status: "error",
			errorType: this.name,
			hint: hintFor(this.name),
			errorCode: this.errorCode,
			code: errorCodeFor(this.name),
			message: Util.stripVTControlCharacters(this.message)
		};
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

	/** The invalid flag or option value this error is about, when it is one. */
	public readonly input?: ErrorContext;

	public constructor(message: string, details?: { file?: string; line?: number; input?: ErrorContext }) {
		super(message, 2);
		this.name = "ConfigurationError";
		this.file = details?.file;
		this.line = details?.line;
		this.input = details?.input;
	}

	/** Produce the machine-readable representation of this error. */
	public override toStructured(): StructuredError {
		const base = super.toStructured();
		const context = cleanContext({ ...(this.file && { file: this.file }), ...this.input });

		return {
			...base,
			context,
			file: this.file,
			line: this.line,
			code: this.input ? "VALIDATION_ERROR" : base.code
		};
	}
}

/**
 * Thrown when a requested task cannot be resolved within the project.
 *
 * @public
 */
export class TaskNotFoundError extends NadleError {
	/** The task declaring the missing dependency, when it is one. */
	public readonly task?: string;
	/** Close task names, or the available ones when none is close. */
	public readonly suggestions?: readonly string[];

	/** The task name or workspace pattern the caller typed, when it came from the command line. */
	public readonly input?: string;
	/** What `input` names: `task` (the default) or `workspace`. */
	public readonly field: "task" | "workspace";

	public constructor(message: string, details?: { task?: string; input?: string; field?: "task" | "workspace"; suggestions?: readonly string[] }) {
		super(message, 3);
		this.name = "TaskNotFoundError";
		this.task = details?.task;
		this.input = details?.input;
		this.field = details?.field ?? "task";
		this.suggestions = details?.suggestions;
	}

	/** Produce the machine-readable representation of this error. */
	public override toStructured(): StructuredError {
		const context = cleanContext(
			this.task ? { task: this.task, field: "dependency", observed: this.input } : { field: this.field, observed: this.input }
		);

		return { ...super.toStructured(), context, task: this.task, suggestions: this.suggestions };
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
		const hint = sanitizeText(hintFor(this.name, this.task));

		return { ...super.toStructured(), hint, task: this.task, context: this.task ? { task: this.task } : {} };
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
