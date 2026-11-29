import Path from "node:path";
import Util from "node:util";
import ChildProcess from "node:child_process";

import { ConfigurationError } from "../utilities/nadle-error.js";

const execFile = Util.promisify(ChildProcess.execFile);

/**
 * Files changed since `ref`, as absolute paths. Runs `git diff --name-only <ref>`
 * from the repository root so the returned paths are stable regardless of cwd.
 * Throws a ConfigurationError if git is unavailable, the directory is not a repo,
 * or the ref is invalid.
 */
export async function getChangedFiles(ref: string, cwd: string): Promise<string[]> {
	let repoRoot: string;

	try {
		const { stdout } = await execFile("git", ["rev-parse", "--show-toplevel"], { cwd });
		repoRoot = stdout.trim();
	} catch (error) {
		throw new ConfigurationError(`Cannot determine the git repository for --since: ${gitErrorMessage(error)}`);
	}

	try {
		const { stdout } = await execFile("git", ["diff", "--name-only", ref], { cwd: repoRoot });

		return stdout
			.split("\n")
			.map((line) => line.trim())
			.filter(Boolean)
			.map((relative) => Path.resolve(repoRoot, relative));
	} catch (error) {
		throw new ConfigurationError(`git diff against "${ref}" failed: ${gitErrorMessage(error)}`);
	}
}

function gitErrorMessage(error: unknown): string {
	if (error && typeof error === "object" && "stderr" in error && typeof error.stderr === "string" && error.stderr.trim()) {
		return error.stderr.trim();
	}

	return error instanceof Error ? error.message : String(error);
}

/** Why a workspace is selected by `--since`. */
export type WorkspaceReason = { readonly files: number; readonly kind: "changed" } | { readonly kind: "dependent"; readonly of: readonly string[] };

interface AffectedInput {
	/** Also select the workspaces that depend, transitively, on a changed workspace. */
	readonly includeDependents?: boolean;
	/** Absolute paths of files changed since the ref. */
	readonly changedFiles: readonly string[];
	/** Every task id in the scheduled graph (the requested roots, expanded, plus their dependencies). */
	readonly scheduledTasks: readonly string[];
	/** Absolute directory of each workspace; most-specific match wins (computed internally). */
	readonly workspaceDirs: ReadonlyMap<string, string>;
	/** Workspace id a task belongs to. */
	readonly getWorkspaceId: (taskId: string) => string;
	/** Direct workspace dependencies per workspace id; with `includeDependents`, dependents of changed workspaces are selected too. */
	readonly workspaceDependencies?: ReadonlyMap<string, readonly string[]>;
	/** Transitive dependency task ids of a task (excluding itself). */
	readonly getTransitiveDependencies: (taskId: string) => Iterable<string>;
}

/**
 * From the full scheduled graph, return the task ids that should run because a
 * changed file lies within their workspace directory ("directly affected"), together
 * with the dependencies those tasks need. A task with no dirty workspace runs only
 * when something downstream of it is affected — i.e. it is a dependency of a directly
 * affected task. Pure — all project and scheduler lookups are injected.
 */
export function computeAffectedTasks(input: AffectedInput): string[] {
	const { scheduledTasks, getWorkspaceId, getTransitiveDependencies } = input;

	const selected = selectWorkspaces(input);

	if (selected.size === 0) {
		return [];
	}

	const toRun = new Set<string>();

	for (const taskId of scheduledTasks) {
		if (selected.has(getWorkspaceId(taskId))) {
			toRun.add(taskId);

			// A directly affected task still needs its dependencies to produce its inputs.
			for (const dep of getTransitiveDependencies(taskId)) {
				toRun.add(dep);
			}
		}
	}

	return [...toRun];
}

/** The workspaces `--since` selects, each with the reason: changed files, or depending on a changed workspace. */
export function selectWorkspaces(input: AffectedInput): Map<string, WorkspaceReason> {
	const changed = changedFileCounts(input.changedFiles, input.workspaceDirs);
	const reasons = new Map<string, WorkspaceReason>([...changed].map(([id, files]) => [id, { files, kind: "changed" }]));

	if (!input.includeDependents || !input.workspaceDependencies) {
		return reasons;
	}

	const dependentsOf = reverseEdges(input.workspaceDependencies);

	for (const origin of changed.keys()) {
		for (const dependent of reachable(origin, dependentsOf)) {
			const current = reasons.get(dependent);

			if (current?.kind === "changed") {
				continue;
			}

			reasons.set(dependent, { kind: "dependent", of: [...(current?.of ?? []), origin] });
		}
	}

	return reasons;
}

function reverseEdges(dependencies: ReadonlyMap<string, readonly string[]>): Map<string, string[]> {
	const dependents = new Map<string, string[]>();

	for (const [workspaceId, upstreams] of dependencies) {
		for (const upstream of upstreams) {
			dependents.set(upstream, [...(dependents.get(upstream) ?? []), workspaceId]);
		}
	}

	return dependents;
}

function reachable(start: string, edges: ReadonlyMap<string, readonly string[]>): Set<string> {
	const seen = new Set<string>();
	const queue = [start];

	for (const current of queue) {
		for (const next of edges.get(current) ?? []) {
			if (next !== start && !seen.has(next)) {
				seen.add(next);
				queue.push(next);
			}
		}
	}

	return seen;
}

function changedFileCounts(changedFiles: readonly string[], workspaceDirs: ReadonlyMap<string, string>): Map<string, number> {
	// Most specific (longest path) first so a file in a nested package attributes to
	// that package, not its ancestor root workspace.
	const entries = [...workspaceDirs.entries()].sort(([, a], [, b]) => b.length - a.length);
	const counts = new Map<string, number>();

	for (const file of changedFiles) {
		const owner = entries.find(([, dir]) => isWithin(dir, file));

		if (owner) {
			counts.set(owner[0], (counts.get(owner[0]) ?? 0) + 1);
		}
	}

	return counts;
}

function isWithin(dir: string, file: string): boolean {
	const relative = Path.relative(dir, file);

	return relative === "" || (!relative.startsWith("..") && !Path.isAbsolute(relative));
}
