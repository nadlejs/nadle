import type { ScriptFate } from "./types.js";

const LABELS = { skipped: "skipped", wrapped: "wrapped", converted: "converted" } as const;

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
