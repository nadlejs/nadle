import { Declaration } from "./declaration.js";
import { hashFile } from "../../utilities/hash.js";
import { mapLimit } from "../../utilities/map-limit.js";

// Well below the typical descriptor limit (256 on some macOS setups) so hashing never hits EMFILE.
const HASH_CONCURRENCY = 32;

/** A declared file that does not exist is tolerated like an empty glob; this stands in for its hash. */
const ABSENT_FINGERPRINT = "absent";

export type FileFingerprints = {
	[filePath: string]: string;
};

async function hashFileOrAbsent(path: string): Promise<string> {
	try {
		return await hashFile(path);
	} catch (error) {
		if (error instanceof Error && "code" in error && error.code === "ENOENT") {
			return ABSENT_FINGERPRINT;
		}

		throw error;
	}
}

export namespace FileFingerprints {
	/**
	 * Compute fingerprints (hashes) for all files matched by the given declarations and additional files.
	 *
	 * Declarations are resolved concurrently and file paths are deduplicated before hashing,
	 * which runs with bounded concurrency.
	 */
	export async function compute(params: { files?: string[]; workingDir: string; declarations: Declaration[] }): Promise<FileFingerprints> {
		const { files, workingDir, declarations } = params;

		const resolvedPaths = await Promise.all(declarations.map((d) => Declaration.resolve(d, workingDir)));
		const allPaths = [...new Set([...resolvedPaths.flat(), ...(files ?? [])])];

		const fingerprint: FileFingerprints = {};
		await mapLimit(allPaths, HASH_CONCURRENCY, async (path) => (fingerprint[path] = await hashFileOrAbsent(path)));

		return fingerprint;
	}
}
