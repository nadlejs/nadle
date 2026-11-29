import Path from "node:path";

import { type Packages } from "@manypkg/tools";

import { PACKAGE_JSON } from "./constants.js";
import { readJson, isPathExists } from "./fs.js";

interface WorkspacesFieldPackageJson {
	readonly workspaces?: unknown;
}

function isStringArray(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

/**
 * Reads the npm/yarn `workspaces` field of `directory`'s package.json without requiring a
 * lockfile (which the package-manager detectors do). Returns undefined when it is absent.
 */
export async function readWorkspacesField(directory: string): Promise<Packages | undefined> {
	const packageJsonPath = Path.join(directory, PACKAGE_JSON);

	if (!(await isPathExists(packageJsonPath))) {
		return undefined;
	}

	const { workspaces } = await readJson<WorkspacesFieldPackageJson>(packageJsonPath);
	const { NpmTool, YarnTool } = await import("@manypkg/tools");

	if (isStringArray(workspaces)) {
		return NpmTool.getPackages(directory);
	}

	const nested = (workspaces as { packages?: unknown } | undefined)?.packages;

	return isStringArray(nested) ? YarnTool.getPackages(directory) : undefined;
}

/** Number of child workspaces the `workspaces` field declares, or undefined without the field. */
export async function countDeclaredWorkspaces(directory: string): Promise<number | undefined> {
	const packages = await readWorkspacesField(directory);

	return packages?.packages.filter((pkg) => pkg.dir !== packages.rootDir).length;
}
