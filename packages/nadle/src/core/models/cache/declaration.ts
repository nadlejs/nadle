import Path from "node:path";

import fg from "fast-glob";

import { stringify } from "../../utilities/stringify.js";

/**
 * Declaration for file input/output patterns.
 */
export interface FileDeclaration {
	/** The declaration type, always "file". */
	readonly type: "file";
	/** Glob patterns or paths matching files. */
	readonly patterns: string[];
}

/**
 * Declaration for directory input/output patterns.
 */
export interface DirDeclaration {
	/** The declaration type, always "dir". */
	readonly type: "dir";
	/** Glob patterns or paths matching directories. */
	readonly patterns: string[];
}

/**
 * Union type for file or directory declarations.
 */
export type Declaration = FileDeclaration | DirDeclaration;

/** @internal */
export namespace Declaration {
	/**
	 * Resolve a declaration to a list of absolute file paths.
	 *
	 * A pattern with a leading `!` excludes matching paths from every other pattern of the
	 * same declaration.
	 *
	 * @param declaration - The file or directory declaration.
	 * @param workingDir - The working directory for resolving patterns.
	 * @returns A promise resolving to a list of absolute file paths.
	 * @internal
	 */
	export async function resolve(declaration: Declaration, workingDir: string): Promise<string[]> {
		const excludes = declaration.patterns.filter(isNegated).map((pattern) => pattern.slice(1));
		const includes = declaration.patterns.filter((pattern) => !isNegated(pattern));

		if (declaration.type === "file") {
			return (await Promise.all(includes.map((pattern) => resolveFilePattern(pattern, workingDir, excludes)))).flat();
		}

		if (declaration.type === "dir") {
			return (await Promise.all(includes.map((pattern) => resolveDirPattern(pattern, workingDir, excludes)))).flat();
		}

		throw new Error(`Unknown input declaration: ${stringify(declaration)}`);
	}

	function isNegated(pattern: string): boolean {
		return pattern.startsWith("!");
	}

	async function resolveFilePattern(pattern: string, workingDir: string, excludes: string[]): Promise<string[]> {
		const options = { absolute: true, cwd: workingDir, onlyFiles: true, ignore: excludes };

		if (fg.isDynamicPattern(pattern)) {
			return fg(pattern, options);
		}

		// A missing static path stays in the result so hashing it still reports the error.
		const path = Path.resolve(workingDir, pattern);

		if (excludes.length === 0 || (await fg(fg.escapePath(pattern), { ...options, ignore: [] })).length === 0) {
			return [path];
		}

		return fg(fg.escapePath(pattern), options);
	}

	async function resolveDirPattern(pattern: string, workingDir: string, excludes: string[]): Promise<string[]> {
		// Absolute excludes so they also match the absolute directories a dynamic pattern expands to.
		const absoluteExcludes = excludes.map((exclude) => `${fg.convertPathToPattern(workingDir)}/${exclude}`);
		const options = { absolute: true, onlyFiles: true, ignore: [...excludes, ...absoluteExcludes] };

		if (!fg.isDynamicPattern(pattern)) {
			return fg(`${pattern}/**/*`, { ...options, cwd: workingDir });
		}

		const matchedDirs = await fg(pattern, { absolute: true, cwd: workingDir, onlyDirectories: true });
		const nested = await Promise.all(matchedDirs.map((dir) => fg(`${dir}/**/*`, options)));

		return nested.flat();
	}
}
