import micromatch from "micromatch";
import uniq from "lodash-es/uniq.js";
import { type Project, getAllWorkspaces, getWorkspaceByLabelOrId } from "@nadle/project-resolver";

import { highlight } from "../utilities/utils.js";
import { Messages } from "../utilities/messages.js";
import { type Logger } from "../interfaces/logger.js";
import { TaskIdentifier } from "../models/task-identifier.js";
import { TaskNotFoundError } from "../utilities/nadle-error.js";
import { type ResolvedTask } from "../interfaces/resolved-task.js";
import { suggest, hintNames, formatSuggestions, type SuggestionResult } from "../utilities/suggestion.js";
import { isGlob, isCorrected, addressWorkspaces, hasWorkspaceWildcard, resolveAcrossWorkspaces } from "./workspace-address.js";

export class TaskInputResolver {
	public constructor(
		private readonly logger: Logger,
		private readonly taskNamesGetter: (workspace: string) => string[],
		private readonly strictNames = false
	) {}

	public resolve(taskInputs: string[], project: Project): ResolvedTask[] {
		const targetWorkspace = project.currentWorkspaceId;
		const fallbackWorkspace = project.currentWorkspaceId === project.rootWorkspace.id ? undefined : project.rootWorkspace.id;
		const workspaces = uniq(
			getAllWorkspaces(project)
				.flatMap((workspace) => [workspace.label, workspace.id])
				.filter(Boolean)
		);

		return taskInputs.flatMap((taskInput) => {
			const { taskNameInput, workspaceInput } = TaskIdentifier.parser(taskInput);

			if (hasWorkspaceWildcard(workspaceInput)) {
				return resolveAcrossWorkspaces({ project, taskInput, taskNameInput, workspaceInput }, this.taskNamesGetter);
			}

			if (isGlob(taskNameInput)) {
				const targetWorkspaceId =
					workspaceInput === undefined
						? targetWorkspace
						: getWorkspaceByLabelOrId(project, this.resolveWorkspace(workspaceInput, workspaces, project)).id;
				const fallbackWorkspaceId = workspaceInput === undefined ? fallbackWorkspace : undefined;

				return this.resolveGlob({ project, taskInput, taskNameInput, targetWorkspaceId, fallbackWorkspaceId });
			}

			const fanOut = this.fanOutFromRoot(taskNameInput, workspaceInput, project);

			if (fanOut.length > 0) {
				return fanOut;
			}

			let resolvedTask: string;

			if (workspaceInput !== undefined) {
				const suggestedWorkspaceLabelOrId = this.resolveWorkspace(workspaceInput, workspaces, project);

				const workspace = getWorkspaceByLabelOrId(project, suggestedWorkspaceLabelOrId);
				resolvedTask = this.resolveTask({
					project,
					taskNameInput,
					fallbackWorkspaceId: undefined,
					targetWorkspaceId: workspace.id
				});
			} else {
				resolvedTask = this.resolveTask({
					project,
					taskNameInput,
					targetWorkspaceId: targetWorkspace,
					fallbackWorkspaceId: fallbackWorkspace
				});
			}

			const corrected = isCorrected(resolvedTask, { taskNameInput, workspaceInput, targetWorkspace });

			return [{ corrected, rawInput: taskInput, taskId: resolvedTask }];
		});
	}

	/**
	 * A root run of a name only workspaces register runs it in each of them, like a recursive
	 * package-manager run. An exact name only: a typo still reaches the suggestion path.
	 */
	private fanOutFromRoot(taskNameInput: string, workspaceInput: string | undefined, project: Project): ResolvedTask[] {
		const rootId = project.rootWorkspace.id;

		if (workspaceInput !== undefined || project.currentWorkspaceId !== rootId || this.taskNamesGetter(rootId).includes(taskNameInput)) {
			return [];
		}

		return getAllWorkspaces(project)
			.filter(({ id }) => id !== rootId && this.taskNamesGetter(id).includes(taskNameInput))
			.map(({ id }) => ({ corrected: false, rawInput: taskNameInput, taskId: TaskIdentifier.create(id, taskNameInput) }));
	}

	private resolveGlob(options: {
		project: Project;
		taskInput: string;
		taskNameInput: string;
		targetWorkspaceId: string;
		fallbackWorkspaceId: string | undefined;
	}): ResolvedTask[] {
		const { project, taskInput, taskNameInput, targetWorkspaceId, fallbackWorkspaceId } = options;

		const matchIn = (workspaceId: string): ResolvedTask[] =>
			micromatch(this.taskNamesGetter(workspaceId), taskNameInput).map((taskName) => ({
				corrected: false,
				rawInput: taskInput,
				taskId: TaskIdentifier.create(workspaceId, taskName)
			}));

		const matches = matchIn(targetWorkspaceId);

		if (matches.length > 0) {
			return matches;
		}

		if (fallbackWorkspaceId !== undefined) {
			const fallbackMatches = matchIn(getWorkspaceByLabelOrId(project, fallbackWorkspaceId).id);

			if (fallbackMatches.length > 0) {
				return fallbackMatches;
			}
		}

		throw new TaskNotFoundError(Messages.UnresolvedTaskPattern({ targetWorkspaceId, fallbackWorkspaceId, pattern: taskNameInput }), {
			input: taskNameInput
		});
	}

	private resolveTask(options: {
		project: Project;
		taskNameInput: string;
		targetWorkspaceId: string;
		fallbackWorkspaceId: string | undefined;
	}): string {
		const { project, taskNameInput, targetWorkspaceId, fallbackWorkspaceId } = options;
		const elsewhere = this.findInOtherWorkspaces(project, taskNameInput, [targetWorkspaceId, fallbackWorkspaceId]);

		// An exact name in another workspace beats a fuzzy guess among unrelated tasks.
		if (elsewhere.length > 0) {
			throw new TaskNotFoundError(
				Messages.UnresolvedTaskWithSuggestions({
					taskNameInput,
					targetWorkspaceId,
					fallbackWorkspaceId,
					suggestions: formatSuggestions(elsewhere)
				}),
				{ input: taskNameInput, suggestions: elsewhere }
			);
		}

		const resolvedTask = this.suggestName(taskNameInput, this.taskNamesGetter(targetWorkspaceId));

		if (resolvedTask.result !== undefined) {
			return TaskIdentifier.create(targetWorkspaceId, resolvedTask.result);
		}

		let suggestions = resolvedTask.suggestions;

		if (fallbackWorkspaceId !== undefined) {
			const fallbackWorkspace = getWorkspaceByLabelOrId(project, fallbackWorkspaceId);

			const resolvedFallbackTask = this.suggestName(taskNameInput, this.taskNamesGetter(fallbackWorkspace.id));

			if (resolvedFallbackTask.result !== undefined) {
				return TaskIdentifier.create(fallbackWorkspace.id, resolvedFallbackTask.result);
			}

			// In strict mode a correction in the fallback workspace is also a suggestion, not a match.
			if (this.strictNames) {
				suggestions = uniq([...suggestions, ...resolvedFallbackTask.suggestions]);
			}
		}

		const available = uniq([...this.taskNamesGetter(targetWorkspaceId), ...(fallbackWorkspaceId ? this.taskNamesGetter(fallbackWorkspaceId) : [])]);
		const hints = hintNames(suggestions, available);

		throw new TaskNotFoundError(
			Messages.UnresolvedTaskWithSuggestions({
				taskNameInput,
				targetWorkspaceId,
				fallbackWorkspaceId,
				suggestions: hints.text + this.strictNotice()
			}),
			{ input: taskNameInput, suggestions: hints.names }
		);
	}

	// In strict mode only an exact name is a match; a correction becomes a suggestion instead.
	private suggestName(input: string, availableNames: string[]): SuggestionResult {
		const suggestion = suggest(input, availableNames, this.logger);

		if (this.strictNames && suggestion.result !== undefined && suggestion.result !== input) {
			return { result: undefined, suggestions: [suggestion.result] };
		}

		return suggestion;
	}

	private strictNotice(): string {
		return this.strictNames ? ` Names must match exactly because ${highlight("--strict-names")} is set.` : "";
	}

	private findInOtherWorkspaces(project: Project, taskName: string, searched: (string | undefined)[]): string[] {
		const searchedIds = searched.flatMap((id) => (id === undefined ? [] : [getWorkspaceByLabelOrId(project, id).id]));

		if (searchedIds.some((id) => this.taskNamesGetter(id).includes(taskName))) {
			return [];
		}

		return getAllWorkspaces(project)
			.filter(({ id }) => !searchedIds.includes(id) && this.taskNamesGetter(id).includes(taskName))
			.map(({ id }) => TaskIdentifier.create(id, taskName));
	}

	private resolveWorkspace(workspaceInput: string, workspaceLabels: string[], project: Project): string {
		if (!workspaceLabels.includes(workspaceInput)) {
			const addressed = addressWorkspaces(workspaceInput, getAllWorkspaces(project));

			if (addressed.length > 1) {
				throw new TaskNotFoundError(Messages.AmbiguousWorkspace(workspaceInput, addressed), { field: "workspace", input: workspaceInput });
			}

			if (addressed.length === 1) {
				return addressed[0];
			}
		}

		const suggestedWorkspace = this.suggestName(workspaceInput, workspaceLabels);

		if (suggestedWorkspace.result === undefined) {
			throw new TaskNotFoundError(
				Messages.UnresolvedWorkspace(workspaceInput, formatSuggestions(suggestedWorkspace.suggestions) + this.strictNotice()),
				{ field: "workspace", input: workspaceInput }
			);
		}

		return suggestedWorkspace.result;
	}
}
