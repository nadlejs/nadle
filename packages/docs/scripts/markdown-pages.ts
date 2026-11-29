import Path from "node:path";
import Fs from "node:fs/promises";

import { parsePage } from "./page-source.js";

const FENCE = /^\s*(```|~~~)/;
const CONTAINER_OPEN = /^:::\s*([\w-]+)\s*(.*)$/;
const FENCE_TITLE = /^(\s*(?:```|~~~)[^\s[]*)[^[]*\[([^\]]+)\].*$/;
const SITE_LINK = /\]\(((?:\.{1,2}\/|\/docs\/)[^)#\s]*)(#[^)\s]*)?\)/g;

/** Points an extensionless site link at the markdown copy of its page. */
function toMarkdownLink(match: string, path: string, hash = ""): string {
	return /\.\w+$/.test(path) ? match : `](${path.replace(/\/$/, "/index")}.md${hash})`;
}

/** Pages driven by Vue components or layouts have no standalone markdown form. */
export function isEmittable(source: string): boolean {
	return !/^layout:/m.test(source.split("\n---")[0]) && !/^<(script|style)\b/m.test(source);
}

/** Drops the VitePress-only syntax: code-group and callout containers, fence titles, extensionless links. */
export function toMarkdown(source: string): string {
	const { body } = parsePage(source);
	const output: string[] = [];
	let inFence = false;
	let inCallout = false;

	for (const line of body.split("\n")) {
		const prefix = inCallout ? "> " : "";

		if (FENCE.test(line)) {
			const title = inFence ? undefined : FENCE_TITLE.exec(line)?.[2];
			inFence = !inFence;
			output.push(...(title ? [`${prefix}**${title}**`, prefix.trimEnd()] : []));
			output.push(prefix + line.replace(FENCE_TITLE, "$1"));
			continue;
		}

		if (inFence) {
			output.push(prefix + line);
			continue;
		}

		const open = CONTAINER_OPEN.exec(line);

		if (open) {
			inCallout = open[1] !== "code-group";
			output.push(...(inCallout ? [`> **${open[2] || open[1].toUpperCase()}**`] : []));
			continue;
		}

		if (line.trim() === ":::") {
			inCallout = false;
			continue;
		}

		output.push((prefix + line.replace(SITE_LINK, toMarkdownLink)).trimEnd());
	}

	return (
		output
			.join("\n")
			.replace(/\n>(?=\n[^>])/g, "")
			.replace(/\n{3,}/g, "\n\n") + "\n"
	);
}

/** Writes <page>.md into the output directory next to each rendered <page>. */
export async function emitMarkdownPages(srcDir: string, outDir: string, pages: string[]): Promise<number> {
	let emitted = 0;

	for (const page of pages) {
		const source = await Fs.readFile(Path.join(srcDir, page), "utf-8");

		if (!isEmittable(source)) {
			continue;
		}

		await Fs.mkdir(Path.dirname(Path.join(outDir, page)), { recursive: true });
		await Fs.writeFile(Path.join(outDir, page), toMarkdown(source), "utf-8");
		emitted++;
	}

	return emitted;
}
