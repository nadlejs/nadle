import Path from "node:path";
import Fs from "node:fs/promises";

import { JSON_CONTRACTS } from "./core/options/json-contracts.js";
import { buildFlagManifest } from "./core/options/flag-manifest.js";

export interface GuidePage {
	readonly page: string;
	readonly text: string;
	readonly title: string;
	readonly summary: string;
	readonly sections: readonly string[];
}

const slug = (heading: string) =>
	heading
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");

function toPage(page: string, markdown: string, fallbackSummary: string): GuidePage {
	const description = /^description:\s*(.+)$/m.exec(/^---\n([\s\S]*?)\n---\n/.exec(markdown)?.[1] ?? "")?.[1];
	const text = markdown.replace(/^---\n[\s\S]*?\n---\n+/, "").trim();
	const title = /^# (.+)$/m.exec(text)?.[1] ?? page;
	const sections = [...text.matchAll(/^## (.+)$/gm)].map((match) => slug(match[1]));

	return { page, text, title, sections, summary: description ?? fallbackSummary };
}

function renderJsonOutput(): string {
	const parts = JSON_CONTRACTS.map(({ mode, shape, fields, command, description }) => {
		const rows = fields.map(({ name, type, optional, description: text }) => `- \`${name}\` (${type}${optional ? ", optional" : ""}): ${text}`);

		return [`## ${mode}`, `\`${command}\` prints ${shape === "array" ? "an array of objects" : "one object"}. ${description}`, rows.join("\n")].join(
			"\n\n"
		);
	});

	return ["# JSON output", "Fields of each --json document. The same list is in `nadle --capabilities` under `json`.", ...parts].join("\n\n");
}

/** Guide pages shipped in the package: the agent guide, bundled docs pages and the JSON field list. */
export async function loadGuidePages(packageDir: string): Promise<GuidePage[]> {
	const pages: GuidePage[] = [];
	const agent = await Fs.readFile(Path.join(packageDir, "agent-guide.md"), "utf8");

	pages.push(toPage("agent", agent, "Commands for coding agents: find, run and read tasks, exit codes."));

	const dir = Path.join(packageDir, "guide");
	const names = await Fs.readdir(dir).catch(() => [] as string[]);

	for (const name of names.filter((entry) => entry.endsWith(".md")).sort()) {
		pages.push(toPage(name.slice(0, -".md".length), await Fs.readFile(Path.join(dir, name), "utf8"), name));
	}

	pages.push(toPage("json-output", renderJsonOutput(), "Fields of every --json document."));

	return pages;
}

export function readPage(pages: readonly GuidePage[], topic: string): GuidePage | undefined {
	const [name, section] = topic.split("/");
	const page = pages.find((entry) => entry.page === name);

	if (page === undefined || section === undefined) {
		return page;
	}

	const parts = page.text.split(/^(?=## )/m);
	const body = parts.find((part) => part.startsWith("## ") && slug(part.split("\n")[0].slice(3)) === section);

	return body === undefined ? undefined : { ...page, page: topic, sections: [], text: body.trim() };
}

export interface SearchHit {
	readonly name: string;
	readonly summary: string;
	readonly kind: "topic" | "section" | "flag";
}

const SEARCH_LIMIT = 10;

/** Ranks topics, sections and flags by how often the query words occur; a name match counts most. */
export function searchGuide(pages: readonly GuidePage[], query: string): { items: SearchHit[]; truncated: boolean } {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	const score = (name: string, text: string) =>
		words.reduce((sum, word) => sum + (name.toLowerCase().includes(word) ? 5 : 0) + (text.toLowerCase().includes(word) ? 1 : 0), 0);
	const candidates: (SearchHit & { score: number })[] = [
		...pages.map((page) => ({
			name: page.page,
			summary: page.summary,
			kind: "topic" as const,
			score: score(page.page, `${page.title} ${page.summary} ${page.text}`)
		})),
		...pages.flatMap((page) =>
			page.sections.map((section) => ({ summary: page.title, kind: "section" as const, score: score(section, ""), name: `${page.page}/${section}` }))
		),
		...buildFlagManifest().map((flag) => ({
			kind: "flag" as const,
			name: `--${flag.name}`,
			summary: flag.description ?? "",
			score: score(flag.name, flag.description ?? "")
		}))
	];
	const hits = candidates.filter((hit) => hit.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

	return { truncated: hits.length > SEARCH_LIMIT, items: hits.slice(0, SEARCH_LIMIT).map(({ kind, name, summary }) => ({ kind, name, summary })) };
}
