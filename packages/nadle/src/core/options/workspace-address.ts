import micromatch from "micromatch";
import { isRootWorkspaceId } from "@nadle/kernel";
import { type Project, type Workspace, getAllWorkspaces } from "@nadle/project-resolver";

import { Messages } from "../utilities/messages.js";
import { TaskIdentifier } from "../models/task-identifier.js";
import { TaskNotFoundError } from "../utilities/nadle-error.js";
import { type ResolvedTask } from "../interfaces/resolved-task.js";

const WORKSPACE_WILDCARD = "*";

export function hasWorkspaceWildcard(workspaceInput: string | undefined): workspaceInput is string {
	return workspaceInput?.includes(WORKSPACE_WILDCARD) === true;
}

export function isGlob(taskNameInput: string): boolean {
	return /[*?[\]{}!]/.test(taskNameInput);
}

export function isCorrected(
	resolvedTask: string,
	input: { taskNameInput: string; targetWorkspace: string; workspaceInput: string | undefined }
): boolean {
	const { taskNameInput, workspaceInput } = TaskIdentifier.parser(resolvedTask);

	return taskNameInput !== input.taskNameInput || workspaceInput !== (input.workspaceInput ?? input.targetWorkspace);
}

/**
 * Workspace ids matched by a package name, then by a path suffix on a segment boundary.
 * The root workspace is only addressable by its id or label.
 */
export function addressWorkspaces(workspaceInput: string, workspaces: readonly Workspace[]): string[] {
	const children = workspaces.filter(({ id }) => !isRootWorkspaceId(id));
	const byName = children.filter(({ packageJson }) => packageJson.name === workspaceInput);

	if (byName.length > 0) {
		return byName.map(({ id }) => id);
	}

	return children
		.filter(({ id }) => id.endsWith(`:${workspaceInput}`))
		.map(({ id }) => id)
		.sort();
}

/** Non-root workspace ids whose id, label or package name matches a `*` pattern. */
function expandWorkspaceWildcard(pattern: string, workspaces: readonly Workspace[]): string[] {
	return workspaces
		.filter(({ id }) => !isRootWorkspaceId(id))
		.filter(({ id, label, packageJson }) => [id, label, packageJson.name].some((name) => micromatch.isMatch(name, pattern, { dot: true })))
		.map(({ id }) => id);
}

/** Resolve `<workspace pattern>:<task or task glob>` to the matching tasks of every matched workspace. */
export function resolveAcrossWorkspaces(
	options: { project: Project; taskInput: string; taskNameInput: string; workspaceInput: string },
	taskNamesGetter: (workspaceId: string) => string[]
): ResolvedTask[] {
	const { project, taskInput, taskNameInput, workspaceInput } = options;
	const workspaceIds = expandWorkspaceWildcard(workspaceInput, getAllWorkspaces(project));

	if (workspaceIds.length === 0) {
		throw new TaskNotFoundError(Messages.UnresolvedWorkspace(workspaceInput, "No workspace matches this pattern."), {
			field: "workspace",
			input: workspaceInput
		});
	}

	// A workspace without the task is skipped: the pattern selects where the task exists.
	const matchNames = (names: string[]) => (isGlob(taskNameInput) ? micromatch(names, taskNameInput) : names.filter((name) => name === taskNameInput));
	const taskIds = workspaceIds.flatMap((id) => matchNames(taskNamesGetter(id)).map((name) => TaskIdentifier.create(id, name)));

	if (taskIds.length === 0) {
		throw new TaskNotFoundError(
			Messages.UnresolvedTaskPattern({ pattern: taskNameInput, fallbackWorkspaceId: undefined, targetWorkspaceId: workspaceInput }),
			{ input: taskNameInput }
		);
	}

	return taskIds.map((taskId) => ({ taskId, corrected: false, rawInput: taskInput }));
}
