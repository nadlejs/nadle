import Path from "node:path";
import Fs from "node:fs/promises";

import type { ScriptEntry } from "./types.js";
import type { MigrationPlan } from "./plan.js";

const PACKAGE_MANAGERS = new Set(["npm", "pnpm", "yarn", "bun"]);

export interface ScriptRewrite {
	after: string;
	script: string;
	before: string;
}

export interface RewritePlan {
	rewrites: ScriptRewrite[];
	/** Converted scripts left as they are, with the reason. */
	kept: Array<{ script: string; reason: string }>;
}

function keepReason(entry: ScriptEntry, names: Set<string>): string | undefined {
	if (entry.taskType !== "aggregate" && PACKAGE_MANAGERS.has(entry.parsedCommand)) {
		return "the task calls the package manager, which could call it back";
	}

	if (names.has(`pre${entry.name}`)) {
		return `the package manager runs "pre${entry.name}" first and the task runs it again`;
	}

	return undefined;
}

/** Point only natively converted scripts at nadle; a wrapped one would call itself. */
export function planRewrites(all: ScriptEntry[], plan: MigrationPlan): RewritePlan {
	const names = new Set(all.map((entry) => entry.name));
	const converted = new Set(plan.fates.filter((fate) => fate.status === "converted").map((fate) => fate.script));
	const result: RewritePlan = { kept: [], rewrites: [] };

	for (const entry of plan.tasks.filter((task) => converted.has(task.name))) {
		const after = `nadle ${entry.nadleTaskName}`;
		const reason = keepReason(entry, names);

		if (reason !== undefined) {
			result.kept.push({ reason, script: entry.name });
		} else if (entry.command !== after) {
			result.rewrites.push({ after, script: entry.name, before: entry.command });
		}
	}

	return result;
}

export function formatRewriteDiff(plan: RewritePlan): string[] {
	if (plan.rewrites.length === 0 && plan.kept.length === 0) {
		return [];
	}

	const lines = ["package.json scripts:"];

	for (const { after, script, before } of plan.rewrites) {
		lines.push(`  - ${JSON.stringify(script)}: ${JSON.stringify(before)}`);
		lines.push(`  + ${JSON.stringify(script)}: ${JSON.stringify(after)}`);
	}

	for (const { script, reason } of plan.kept) {
		lines.push(`  = ${JSON.stringify(script)} kept: ${reason}`);
	}

	return lines;
}

/** Rewrite the scripts in place, keeping key order and the file's indentation. */
export async function applyRewrites(rootDir: string, rewrites: ScriptRewrite[]): Promise<void> {
	const path = Path.join(rootDir, "package.json");
	const raw = await Fs.readFile(path, "utf8");
	const packageJson = JSON.parse(raw) as { scripts: Record<string, string> };
	const indent = /^([ \t]+)"/m.exec(raw)?.[1] ?? "\t";

	for (const { after, script } of rewrites) {
		packageJson.scripts[script] = after;
	}

	await Fs.writeFile(path, `${JSON.stringify(packageJson, null, indent)}\n`, "utf8");
}
