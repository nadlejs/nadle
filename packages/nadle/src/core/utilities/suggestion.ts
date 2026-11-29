import words from "lodash-es/words.js";
import { distance } from "fastest-levenshtein";

import { highlight } from "./utils.js";
import { type Logger } from "../interfaces/logger.js";

interface Matcher {
	readonly name: string;
	match(input: string, pattern: string): boolean;
}

const InitialsMatcher: Matcher = {
	name: "InitialsMatcher",
	match(input: string, pattern: string): boolean {
		return input.toLowerCase() === getInitials(pattern);
	}
};

const FUZZY_MATCH_THRESHOLD = 2;
const MAX_SUGGESTION_DISTANCE = 3;
const MAX_LISTED_NAMES = 10;
const MIN_SHARED_PREFIX = 3;

const fuzzyMatcher: Matcher = {
	name: "FuzzyMatcher",
	match(input: string, pattern: string): boolean {
		return distance(input.toLowerCase(), pattern.toLowerCase()) <= FUZZY_MATCH_THRESHOLD;
	}
};

function match(input: string, allTasks: string[], matcher: Matcher): string[] {
	return allTasks.filter((task) => matcher.match(input, task));
}

export type SuggestionResult = { result: string } | { result: undefined; suggestions: string[] };

export function suggest(input: string, availableNames: string[], logger?: Pick<Logger, "debug">): SuggestionResult {
	logger?.debug(`Suggesting for input: '${input}' with [${availableNames.join(", ")}]`);

	if (availableNames.includes(input)) {
		return { result: input };
	}

	const initialsMatches = match(input, availableNames, InitialsMatcher);
	logger?.debug(`Using InitialsMatcher: [${initialsMatches.join(", ")}]`);

	if (initialsMatches.length === 1) {
		return { result: initialsMatches[0] };
	}

	const fuzzyMatches = match(input, availableNames, fuzzyMatcher);
	logger?.debug(`Using FuzzyMatcher: [${fuzzyMatches.join(", ")}]`);

	if (fuzzyMatches.length === 1) {
		return { result: fuzzyMatches[0] };
	}

	const suggestedTasks = availableNames
		.flatMap((name) => {
			const score = distance(input, name);

			if (score <= FUZZY_MATCH_THRESHOLD || (score <= MAX_SUGGESTION_DISTANCE && isRelated(input, name))) {
				return { name, score };
			}

			return [];
		})
		.sort((a, b) => a.score - b.score)
		.map(({ name }) => name);
	logger?.debug(`Using LevenshteinMatcher: [${suggestedTasks.join(", ")}]`);

	return { result: undefined, suggestions: suggestedTasks };
}

// A distance of 3 only reads as a typo when the names share a start or one contains the other
// (`build` and `buildDev`); two short unrelated names are often 3 edits apart.
function isRelated(input: string, name: string): boolean {
	const [a, b] = [input.toLowerCase(), name.toLowerCase()];
	let shared = 0;

	while (shared < Math.min(a.length, b.length) && a[shared] === b[shared]) {
		shared++;
	}

	return shared >= MIN_SHARED_PREFIX || a.includes(b) || b.includes(a);
}

function getInitials(name: string): string {
	return words(name)
		.map((w) => w[0])
		.join("")
		.toLowerCase();
}

export function formatSuggestions(suggestions: string[]): string {
	if (suggestions.length === 0) {
		return "";
	}

	const formattedSuggestions = suggestions.map(highlight);

	let displayNames;

	if (formattedSuggestions.length === 1) {
		displayNames = formattedSuggestions[0];
	} else if (formattedSuggestions.length === 2) {
		displayNames = `${formattedSuggestions[0]} or ${formattedSuggestions[1]}`;
	} else {
		displayNames = `${formattedSuggestions.slice(0, -1).join(", ")}, or ${formattedSuggestions.at(-1)}`;
	}

	return `Did you mean ${displayNames}?`;
}

/** The names to offer for an unresolved one: the close matches, else what exists. */
export function hintNames(close: string[], available: string[]): { text: string; names: string[] } {
	if (close.length > 0) {
		return { names: close, text: formatSuggestions(close) };
	}

	if (available.length === 0) {
		return { text: "", names: [] };
	}

	const listed = available.slice(0, MAX_LISTED_NAMES);
	const more = available.length - listed.length;

	return { names: listed, text: `Available tasks: ${listed.map(highlight).join(", ")}${more > 0 ? `, and ${more} more` : ""}.` };
}
