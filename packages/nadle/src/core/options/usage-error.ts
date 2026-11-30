import { distance } from "fastest-levenshtein";

import { CLIOptions } from "./cli-options.js";
import { sanitizeStyled } from "../utilities/sanitize.js";
import { ConfigurationError } from "../utilities/nadle-error.js";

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

function formatUnknown(names: string[], rawArgs: readonly string[]): string {
	const spelled = names.map((name) => spelledName(name, rawArgs));
	const suggestions = spelled.flatMap((name) => closestFlag(name) ?? []).map(displayFlag);
	const label = spelled.length === 1 ? "option" : "options";
	const hint = suggestions.length > 0 ? ` Did you mean ${suggestions.join(", ")}?` : "";

	return `Unknown ${label} ${spelled.map(displayFlag).join(", ")}.${hint} ${HELP_POINTER}`;
}

function formatInvalidValues(message: string): string | undefined {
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

	return `${lines.join(" ")} ${HELP_POINTER}`;
}

/**
 * Turns a parser failure into one actionable line plus the exit code, instead of
 * dumping the full help text with the error last.
 */
export function toUsageError(message: string, cause: Error | undefined, rawArgs: readonly string[]) {
	if (cause instanceof ConfigurationError) {
		return { exitCode: USAGE_EXIT_CODE, message: `${cause.message} ${HELP_POINTER}` };
	}

	const unknown = /^Unknown arguments?: (.+)$/m.exec(message);
	const text =
		(unknown && formatUnknown(unknown[1].split(", "), rawArgs)) ??
		formatInvalidValues(message) ??
		`${message.trim().replace(/\.$/, "")}. ${HELP_POINTER}`;

	return { exitCode: USAGE_EXIT_CODE, message: sanitizeStyled(text, { multiline: true }) };
}
