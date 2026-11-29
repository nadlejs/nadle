import Path from "node:path";
import Fs from "node:fs/promises";

export const BEGIN_MARKER = "<!-- nadle:begin -->";
export const END_MARKER = "<!-- nadle:end -->";

export type AgentsOutcome = "created" | "updated" | "unchanged" | "skipped";

function renderSection(runner: string): string {
	return [
		BEGIN_MARKER,
		"## Nadle",
		"",
		`This project runs its tasks with Nadle. Run it as \`${runner}\`.`,
		"",
		`- List tasks: \`${runner} --list --json\``,
		`- Run tasks: \`${runner} <task> --reporter agent\` for plain output; add \`--why\` for cache verdicts`,
		"- Add `--strict-names` so a mistyped task name fails instead of being corrected",
		"- Exit codes: 0 success, 1 task failed, 2 configuration error, 3 task not found, 4 cycle",
		"- Guide: `node_modules/nadle/agent-guide.md`, docs: https://nadle.dev/llms.txt",
		END_MARKER
	].join("\n");
}

/** Replace the marked section in place, or append one. Null when the markers are unbalanced. */
export function upsertSection(existing: string, runner: string): string | null {
	const eol = existing.includes("\r\n") ? "\r\n" : "\n";
	const section = renderSection(runner).replaceAll("\n", eol);
	const begin = existing.indexOf(BEGIN_MARKER);
	const end = existing.indexOf(END_MARKER, begin + 1);

	if (begin !== -1 && end > begin) {
		return existing.slice(0, begin) + section + existing.slice(end + END_MARKER.length);
	}

	if (begin !== -1 || existing.includes(END_MARKER)) {
		return null;
	}

	if (existing.trim() === "") {
		return section + eol;
	}

	return existing.replace(/\s*$/, "") + eol + eol + section + eol;
}

/** Add or refresh the marked nadle section in AGENTS.md at the project root. */
export async function writeAgentsSection(rootDir: string, runner: string): Promise<AgentsOutcome> {
	const filePath = Path.join(rootDir, "AGENTS.md");
	const existing = await Fs.readFile(filePath, "utf8").catch(() => null);
	const next = upsertSection(existing ?? "", runner);

	if (next === null) {
		return "skipped";
	}

	if (next === existing) {
		return "unchanged";
	}

	await Fs.writeFile(filePath, next, "utf8");

	return existing === null ? "created" : "updated";
}
