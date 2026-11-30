import { it, expect, describe } from "vite-plus/test";

import { sanitizeText, sanitizeStyled, escapeJsonText } from "../../src/core/utilities/sanitize.js";

describe("sanitizeText", () => {
	it("strips escape sequences and shows overrides and invisible characters", () => {
		expect(sanitizeText("a\u001b[2Jb\u001b]0;t\u0007c\u202Ed\u200be")).toBe("abc\\u{202E}d\\u{200B}e");
	});

	it("escapes newline and tab only for single-line fields", () => {
		expect(sanitizeText("a\nb\tc")).toBe("a\\u{A}b\\u{9}c");
		expect(sanitizeText("a\nb\tc", { multiline: true })).toBe("a\nb\tc");
		expect(sanitizeText("a\rb", { multiline: true })).toBe("a\\u{D}b");
	});
});

describe("sanitizeStyled", () => {
	it("keeps harmless colors and drops hiding styles", () => {
		expect(sanitizeStyled("\u001b[1mx\u001b[22m\u001b[8my\u001b[2Jz")).toBe("\u001b[1mx\u001b[22myz");
	});
});

describe("escapeJsonText", () => {
	it("escapes overrides without changing the decoded value", () => {
		const value = "pay\u202Eusd\u200b";
		const text = escapeJsonText(JSON.stringify(value));

		expect(text).toBe('"pay\\u202eusd\\u200b"');
		expect(JSON.parse(text)).toBe(value);
	});
});
