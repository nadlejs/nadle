import Path from "node:path";
import Fs from "node:fs/promises";

import { SITE_URL } from "./page-source.js";

const distDir = Path.join(import.meta.dirname, "..", ".vitepress", "dist");
const exists = (file: string) =>
	Fs.access(file).then(
		() => true,
		() => false
	);

/** Guards the markdown form of the docs: every page has one, llms.txt links only existing ones, no VitePress syntax is left. */
async function findProblems(): Promise<{ pages: number; problems: string[] }> {
	const entries = await Fs.readdir(distDir, { recursive: true });
	const docPages = entries.filter((entry) => /^docs[\\/].*\.html$/.test(entry));
	const problems: string[] = [];

	for (const page of docPages) {
		const file = Path.join(distDir, page.replace(/\.html$/, ".md"));

		if (!(await exists(file))) {
			problems.push(`${page}: no markdown copy`);
		} else if (/^:::|^<script/m.test(await Fs.readFile(file, "utf-8"))) {
			problems.push(`${page}: markdown copy still has VitePress-only syntax`);
		}
	}

	const llms = await Fs.readFile(Path.join(distDir, "llms.txt"), "utf-8");

	for (const [, url] of llms.matchAll(/\]\((https:\/\/nadle\.dev\/[^)]+)\)/g)) {
		if (url.startsWith(`${SITE_URL}/spec/`)) {
			continue;
		}

		if (!url.endsWith(".md") || !(await exists(Path.join(distDir, url.slice(SITE_URL.length))))) {
			problems.push(`llms.txt: ${url} is not an emitted markdown page`);
		}
	}

	return { problems, pages: docPages.length };
}

const { pages, problems } = await findProblems();

if (pages === 0 || problems.length > 0) {
	console.error(pages === 0 ? "No docs pages found in the build output." : problems.join("\n"));
	process.exitCode = 1;
} else {
	console.log(`Checked ${pages} docs pages: each has a markdown copy and llms.txt links only those.`);
}
