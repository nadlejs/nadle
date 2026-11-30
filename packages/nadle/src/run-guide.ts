import Process from "node:process";

import { sanitizeText } from "./core/utilities/sanitize.js";
import { readPage, searchGuide, loadGuidePages } from "./guide.js";

const out = (text: string): void => void Process.stdout.write(`${text}\n`);

function listing(pages: Awaited<ReturnType<typeof loadGuidePages>>) {
	return pages.map(({ page, title, summary, sections }) => ({ page, title, summary, sections }));
}

/** Handles --guide and --guide-search before any project is resolved; returns when neither is set. */
export async function runGuideIfRequested(argv: Record<string, unknown>, packageDir: string): Promise<void> {
	if (argv.guide === undefined && argv.guideSearch === undefined) {
		return;
	}

	await runGuide(packageDir, { json: Boolean(argv.json), topic: argv.guide as string | undefined, query: argv.guideSearch as string | undefined });
	Process.exit(0);
}

/** Prints the shipped guide, a topic or a search result; exits 1 on an unknown topic. Needs no project. */
async function runGuide(packageDir: string, options: { json: boolean; topic?: string; query?: string }): Promise<void> {
	const pages = await loadGuidePages(packageDir);

	if (options.query !== undefined) {
		const result = searchGuide(pages, options.query);

		if (options.json) {
			return out(JSON.stringify(result, null, 2));
		}

		result.items.forEach(({ kind, name, summary }) => out(`${kind.padEnd(8)} ${name.padEnd(28)} ${summary}`));
		out(result.items.length === 0 ? "No match. List topics with: nadle --guide" : "Read one with: nadle --guide <topic>");

		return;
	}

	if (options.topic === undefined || options.topic === "") {
		if (options.json) {
			return out(JSON.stringify({ pages: listing(pages) }, null, 2));
		}

		out(pages[0].text);
		out("\n## Topics\n");
		pages.forEach(({ page, summary }) => out(`  ${page.padEnd(16)} ${summary}`));
		out("\nRead one with: nadle --guide <topic>   Search: nadle --guide-search <word>");

		return;
	}

	const page = readPage(pages, options.topic);

	if (page === undefined) {
		const topic = sanitizeText(options.topic);
		Process.stderr.write(
			`Unknown guide topic ${topic}. Topics: ${pages.map((entry) => entry.page).join(", ")}. Try: nadle --guide-search ${topic}\n`
		);
		Process.exit(1);
	}

	out(options.json ? JSON.stringify({ page: page.page, text: page.text, title: page.title, summary: page.summary }, null, 2) : page.text);
}
