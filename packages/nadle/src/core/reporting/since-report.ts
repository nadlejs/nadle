import { isRootWorkspaceId } from "@nadle/project-resolver";

import { type WorkspaceReason } from "../engine/affected.js";

export interface SinceWorkspaceEntry {
	readonly workspace: string;
	readonly changedFiles?: number;
	readonly dependentOf?: readonly string[];
	/** "dependency" = not selected itself, pulled in because a selected task needs it. */
	readonly reason: "changed" | "root-change" | "dependent" | "dependency";
}

/** One entry per workspace in the plan, in plan order, saying why it is there. */
export function describeSinceWorkspaces(workspaceIds: readonly string[], reasons: ReadonlyMap<string, WorkspaceReason>): SinceWorkspaceEntry[] {
	return [...new Set(workspaceIds)].map((workspace) => {
		const reason = reasons.get(workspace);

		if (reason?.kind === "dependent") {
			return { workspace, reason: "dependent", dependentOf: reason.of };
		}

		if (reason?.kind === "changed") {
			return { workspace, changedFiles: reason.files, reason: isRootWorkspaceId(workspace) ? "root-change" : "changed" };
		}

		return { workspace, reason: "dependency" };
	});
}

export function formatSinceReason(entry: SinceWorkspaceEntry): string {
	switch (entry.reason) {
		case "root-change":
			return `root change (${plural(entry.changedFiles ?? 0)}; root files affect every workspace)`;
		case "changed":
			return plural(entry.changedFiles ?? 0);
		case "dependent":
			return `dependent of ${(entry.dependentOf ?? []).join(", ")}`;
		default:
			return "dependency of a selected task";
	}
}

function plural(count: number): string {
	return `${count} changed file${count === 1 ? "" : "s"}`;
}
