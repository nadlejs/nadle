import { type Logger } from "../interfaces/logger.js";

const PREFIXED_LEVELS = ["log", "info", "warn", "error"] as const;

/**
 * Wraps a task logger so every line of a string message starts with `[label] `. Parallel
 * tasks share one output stream, so without it a line cannot be traced back to its task.
 * Debug output and non-string messages pass through.
 */
export function withTaskPrefix(logger: Logger, label: string): Logger {
	const prefix = `[${label}]`;
	const prefixed = { ...logger };

	for (const level of PREFIXED_LEVELS) {
		prefixed[level] = (message, ...args) => {
			if (typeof message !== "string") {
				return logger[level](message, ...args);
			}

			const lines = message.split("\n").map((line) => (line === "" ? prefix : `${prefix} ${line}`));

			return logger[level](lines.join("\n"), ...args);
		};
	}

	return prefixed;
}
