import Util from "node:util";

import { distance } from "fastest-levenshtein";

import { CLIOptions } from "./cli-options.js";
import { sanitizeStyled } from "../utilities/sanitize.js";
import { ConfigurationError, type StructuredError } from "../utilities/nadle-error.js";
import { cleanContext, HELP_COMMAND, type ErrorContext } from "../utilities/error-record.js";

interface FlagDefinition {
	type?: string;
	hidden?: boolean;
}

// Same code yargs used before this module existed; the spec's configuration code (2) is not adopted.
export const USAGE_EXIT_CODE = 1;
const HELP_POINTER = "Run nadle --help for all options.";

function knownFlagNames(): string[] {
	const names = ["help", "version"];

	for (const { key, options } of Object.values(CLIOptions)) {
		const { type, hidden } = options as FlagDefinition;

		if (hidden) {
			continue;
		}

		names.push(key);

		// yargs accepts --no-<flag> for every boolean flag, so typos of those deserve a hint too.
		if (type === "boolean" && !key.startsWith("no-")) {
			names.push(`no-${key}`);
		}
	}

	return names;
}

function closestFlag(name: string): string | undefined {
	if (name.length < 3) {
		return undefined;
	}

	const maxDistance = Math.min(3, Math.floor(name.length / 2));
	let best: { flag: string; score: number } | undefined;

	for (const flag of knownFlagNames()) {
		const score = distance(name, flag);

		if (score <= maxDistance && (best === undefined || score < best.score)) {
			best = { flag, score };
		}
	}

	return best?.flag;
}

/** Flag names in the arguments that no option, alias or negation accepts. */
export function findUnknownFlags(rawArgs: readonly string[]): string[] {
	const known = new Set(knownFlagNames());

	for (const { options } of Object.values(CLIOptions)) {
		const { alias } = options as { alias?: string };

		if (alias) {
			known.add(alias);
		}
	}

	const end = rawArgs.indexOf("--");
	const flagArgs = rawArgs.slice(0, end === -1 ? undefined : end);

	return flagArgs.flatMap((arg) => {
		const match = /^--?([^=]+)/.exec(arg);

		return match && !known.has(match[1]) ? [match[1]] : [];
	});
}

/** Recovers how the user spelled a flag, since yargs reports --no-x as the bare name x. */
function spelledName(unknown: string, rawArgs: readonly string[]): string {
	const flagArgs = rawArgs.slice(0, rawArgs.indexOf("--") === -1 ? undefined : rawArgs.indexOf("--"));

	for (const arg of flagArgs) {
		const match = /^--?([^=]+)/.exec(arg);

		if (match && (match[1] === unknown || match[1] === `no-${unknown}`)) {
			return match[1];
		}
	}

	return unknown;
}

function displayFlag(name: string): string {
	return name.length === 1 ? `-${name}` : `--${name}`;
}

interface UsageFailure {
	text: string;
	code: string;
	context: ErrorContext;
	suggestions?: string[];
}

function formatUnknown(names: string[], rawArgs: readonly string[]): UsageFailure {
	const spelled = names.map((name) => spelledName(name, rawArgs));
	const suggestions = spelled.flatMap((name) => closestFlag(name) ?? []).map(displayFlag);
	const label = spelled.length === 1 ? "option" : "options";
	const hint = suggestions.length > 0 ? ` Did you mean ${suggestions.join(", ")}?` : "";
	const first = displayFlag(spelled[0]);

	return {
		code: "UNKNOWN_OPTION",
		context: { field: first, observed: first },
		suggestions: suggestions.length > 0 ? suggestions : undefined,
		text: `Unknown ${label} ${spelled.map(displayFlag).join(", ")}.${hint} ${HELP_POINTER}`
	};
}

function formatInvalidValues(message: string): UsageFailure | undefined {
	const matches = [...message.matchAll(/Argument: ([^,]+), Given: (.+?), Choices: (.*)$/gm)];

	if (matches.length === 0) {
		return undefined;
	}

	const lines = matches.map(([, flag, given, choices]) => {
		const allowed = choices
			.split(", ")
			.map((choice) => choice.replace(/^"|"$/g, ""))
			.filter(Boolean);

		return `Invalid value ${given} for --${flag}. Allowed values: ${allowed.join(", ")}.`;
	});

	const [, flag, given, choices] = matches[0];
	const allowed = choices
		.split(", ")
		.map((choice) => choice.replace(/^"|"$/g, ""))
		.filter(Boolean);

	return {
		code: "VALIDATION_ERROR",
		text: `${lines.join(" ")} ${HELP_POINTER}`,
		context: { allowed, field: `--${flag}`, observed: given.replace(/^"|"$/g, "") }
	};
}

/** Machine output is decided from the raw arguments, since the parser failed before options exist. */
export function wantsMachineOutput(rawArgs: readonly string[]): boolean {
	const args = rawArgs.slice(0, rawArgs.indexOf("--") === -1 ? undefined : rawArgs.indexOf("--"));

	return args.some((arg, index) => arg === "--json" || arg === "--reporter=agent" || (arg === "--reporter" && args[index + 1] === "agent"));
}

function describeFailure(message: string, cause: Error | undefined, rawArgs: readonly string[]): UsageFailure {
	if (cause instanceof ConfigurationError) {
		const { code, context } = cause.toStructured();

		return { code, context, text: `${cause.message} ${HELP_POINTER}` };
	}

	const workers = /Invalid value for --((?:min|max)-workers)\..*Got: (.*?)\.?$/m.exec(Util.stripVTControlCharacters(message));
	const missing = /^Not enough arguments following: (.+)$/m.exec(message);
	const unknown = /^Unknown arguments?: (.+)$/m.exec(message);

	if (workers) {
		return {
			code: "VALIDATION_ERROR",
			text: `${message.trim().replace(/\.$/, "")}. ${HELP_POINTER}`,
			context: { observed: workers[2], field: `--${workers[1]}`, expected: "an integer or a percentage" }
		};
	}

	return (
		(unknown && formatUnknown(unknown[1].split(", "), rawArgs)) ||
		formatInvalidValues(message) || {
			code: "VALIDATION_ERROR",
			context: missing ? { field: displayFlag(missing[1]) } : {},
			text: `${message.trim().replace(/\.$/, "")}. ${HELP_POINTER}`
		}
	);
}

/**
 * Turns a parser failure into one actionable line plus the exit code, instead of
 * dumping the full help text with the error last. The record is the structured form.
 */
export function toUsageError(message: string, cause: Error | undefined, rawArgs: readonly string[]) {
	const { text, code, context, suggestions } = describeFailure(message, cause, rawArgs);
	const record: StructuredError = {
		code,
		suggestions,
		status: "error",
		hint: HELP_COMMAND,
		errorCode: USAGE_EXIT_CODE,
		context: cleanContext(context),
		message: Util.stripVTControlCharacters(text),
		errorType: cause instanceof ConfigurationError ? "ConfigurationError" : "UsageError"
	};

	return { record, exitCode: USAGE_EXIT_CODE, message: sanitizeStyled(text, { multiline: true }) };
}
