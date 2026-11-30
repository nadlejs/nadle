/* eslint-disable no-control-regex -- matching control characters is the purpose of this file */
import Util from "node:util";

// Controls other than tab/newline, DEL, C1, then direction overrides/isolates and invisible characters.
const UNSAFE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;
const UNSAFE_OR_BREAK = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;
const SGR = /\u001b\[([0-9;]*)m/g;
const JSON_UNSAFE = /[\u007f-\u009f\u061c\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;

const visible = (char: string) => `\\u{${char.codePointAt(0)!.toString(16).toUpperCase()}}`;

/**
 * Neutralize text nadle did not author: escape sequences are stripped, other control,
 * direction-changing and invisible characters are shown as \\u{XXXX}. Newlines and tabs
 * survive only when `multiline` is set.
 */
export function sanitizeText(text: string, options: { multiline?: boolean } = {}): string {
	return Util.stripVTControlCharacters(text).replace(options.multiline ? UNSAFE : UNSAFE_OR_BREAK, visible);
}

// Hidden (8) and blinking (5, 6) styles would let foreign text disguise itself.
function isHarmlessStyle(params: string): boolean {
	const codes = params.split(";");

	for (let index = 0; index < codes.length; index++) {
		if (codes[index] === "38" || codes[index] === "48") {
			index += codes[index + 1] === "2" ? 4 : 2;
			continue;
		}

		if (["5", "6", "8"].includes(codes[index])) {
			return false;
		}
	}

	return true;
}

/** Like {@link sanitizeText} but keeps nadle's own color codes, for strings already styled. */
export function sanitizeStyled(text: string, options: { multiline?: boolean } = {}): string {
	const kept: string[] = [];
	const marked = text.replace(SGR, (sequence, params: string) => {
		if (!isHarmlessStyle(params)) {
			return "";
		}

		kept.push(sequence);

		return `\ue000${kept.length - 1}\ue001`;
	});

	return sanitizeText(marked, options).replace(/\ue000(\d+)\ue001/g, (_match, index: string) => kept[Number(index)] ?? "");
}

/** Escape direction-changing and invisible characters in serialized JSON; decoded values are unchanged. */
export function escapeJsonText(json: string): string {
	return json.replace(JSON_UNSAFE, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
