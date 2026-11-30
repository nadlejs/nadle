import { escapeJsonText } from "./sanitize.js";

export function stringify(value: unknown) {
	const json = JSON.stringify(value, null, 2);

	// JSON.stringify returns undefined for undefined input; callers print it as is.
	return typeof json === "string" ? escapeJsonText(json) : json;
}
