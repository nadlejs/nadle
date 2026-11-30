import Fs from "node:fs/promises";

import { BaseHandler } from "./base-handler.js";

export class CleanCacheHandler extends BaseHandler {
	public readonly name = "clean-cache";
	public readonly description = "Cleans the cache directory.";

	public canHandle(): boolean {
		return this.context.options.cleanCache;
	}

	public async handle() {
		const { dryRun, cacheDir } = this.context.options;

		if (dryRun) {
			this.context.logger.log(`Would delete the cache at ${cacheDir} (dry run, nothing deleted).`);

			return;
		}

		try {
			this.context.logger.log(`Cleaning cache at ${cacheDir}...`);
			await Fs.rm(cacheDir, { force: true, recursive: true });
		} catch (error) {
			this.context.logger.error(`Failed to clean cache at ${cacheDir}:`, error);
			throw error;
		}
	}
}
