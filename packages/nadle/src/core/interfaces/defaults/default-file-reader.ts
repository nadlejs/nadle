import Url from "node:url";
import Fs from "node:fs/promises";

import { createJiti } from "jiti";
import { SUPPORT_EXTENSIONS } from "@nadle/project-resolver";

import { type FileReader } from "../file-reader.js";
import { Messages } from "../../utilities/messages.js";
import { NadleError, ConfigurationError } from "../../utilities/nadle-error.js";

const REQUIRE_NADLE = /\brequire\(\s*["']nadle["']\s*\)/;
const COMMONJS_HINT =
	'Nadle configs must be ESM: write `import { tasks } from "nadle"` in nadle.config.ts or nadle.config.mjs, not `require("nadle")`.';

/** The line the stack (or message) of a load failure reports inside the config file. */
function locateInConfig(filePath: string, text: string): number | undefined {
	const spellings = [filePath, filePath.replaceAll("\\", "/"), Url.pathToFileURL(filePath).toString()];

	for (const textLine of text.split("\n")) {
		for (const spelling of spellings) {
			const index = textLine.indexOf(spelling);
			const line = index === -1 ? undefined : /^:(\d+):\d+/.exec(textLine.slice(index + spelling.length))?.[1];

			if (line !== undefined) {
				return Number(line);
			}
		}
	}

	return undefined;
}

async function usesCommonJs(filePath: string, reason: string): Promise<boolean> {
	if (reason.includes('No "exports" main defined')) {
		return true;
	}

	return REQUIRE_NADLE.test(await Fs.readFile(filePath, "utf8").catch(() => ""));
}

export class DefaultFileReader implements FileReader {
	private readonly reader = createJiti(import.meta.url, {
		interopDefault: true,
		extensions: SUPPORT_EXTENSIONS.map((ext) => `.${ext}`)
	});

	public async read(filePath: string) {
		try {
			await this.reader.import(Url.pathToFileURL(filePath).toString());
		} catch (error) {
			if (error instanceof NadleError) {
				throw error;
			}

			const reason = error instanceof Error ? error.message : String(error);
			const hint = (await usesCommonJs(filePath, reason)) ? ` ${COMMONJS_HINT}` : "";

			const line = locateInConfig(filePath, error instanceof Error ? (error.stack ?? reason) : reason);
			const where = line === undefined || reason.includes(`${filePath}:${line}`) ? "" : ` (line ${line})`;

			throw new ConfigurationError(`${Messages.ConfigFileLoadFailed(filePath, reason)}${where}${hint}`, { line, file: filePath });
		}
	}
}
