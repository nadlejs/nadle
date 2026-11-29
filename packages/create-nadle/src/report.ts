import type { ScriptFate } from "./types.js";
import type { MigrationPlan } from "./plan.js";

const LABELS = {
	skipped: "skipped",
	wrapped: "wrapped",
	converted: "converted"
} as const;

/** One line per script, plus one line per rename, so nothing is dropped silently. */
export function formatReport(fates: ScriptFate[]): string[] {
	if (fates.length === 0) {
		return [];
	}

	const nameWidth = Math.max(...fates.map((fate) => fate.script.length));
	const taskWidth = Math.max(...fates.map((fate) => (fate.taskName ?? "").length));
	const lines = ["Scripts:"];

	for (const fate of fates) {
		const target = fate.taskName === undefined ? "" : `-> ${fate.taskName}`;

		const status = `${LABELS[fate.status]} (${fate.detail})`;

		lines.push(`  ${fate.script.padEnd(nameWidth)}  ${target.padEnd(taskWidth + 3)}  ${status}`);
	}

	const renames = fates.filter((fate) => fate.taskName !== undefined && fate.taskName !== fate.script);

	if (renames.length > 0) {
		lines.push("Renamed (a colon separates workspaces in nadle, so task names avoid it):");

		for (const fate of renames) {
			lines.push(`  ${fate.script} -> ${fate.taskName}`);
		}
	}

	return lines;
}

function describe(fates: ScriptFate[]): string {
	return fates.map((fate) => `${fate.script} (${fate.detail})`).join(", ");
}

/** What the generated config still lacks, so the user knows where the hand work is. */
export function formatHandWork(plan: MigrationPlan, hasTurbo: boolean): string[] {
	const typed = new Map(plan.tasks.map((task) => [task.name, task.taskType]));
	const uncached = plan.fates.filter((fate) => fate.status !== "skipped" && typed.get(fate.script) !== "aggregate");
	const wrapped = plan.fates.filter((fate) => fate.status === "wrapped");
	const left = plan.fates.filter((fate) => fate.status === "skipped");
	const lines: string[] = [];

	if (uncached.length > 0) {
		lines.push(`  No inputs or outputs, so not cached: ${uncached.map((fate) => fate.taskName).join(", ")}`);
	}

	if (wrapped.length > 0) {
		lines.push(`  Wrapped, run through the package manager: ${describe(wrapped)}`);
	}

	if (left.length > 0) {
		lines.push(`  Left in package.json: ${describe(left)}`);
	}

	if (hasTurbo) {
		lines.push("  turbo.json was not read: carry its dependsOn, inputs and outputs over by hand");
	}

	return lines.length === 0 ? [] : ["Still needs hand work:", ...lines];
}
