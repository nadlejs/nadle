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

			throw new ConfigurationError(`${Messages.ConfigFileLoadFailed(filePath, reason)}${hint}`);
		}
	}
}
