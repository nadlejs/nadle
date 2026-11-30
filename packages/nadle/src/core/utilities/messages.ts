import { COLON } from "@nadle/kernel";
import { CONFIG_FILE_PATTERN } from "@nadle/project-resolver";

import { highlight } from "./utils.js";
import { sanitizeText } from "./sanitize.js";

function colonHint(taskName: string, dashForm: string | undefined): string {
	if (!taskName.includes(COLON)) {
		return "";
	}

	const tryDash = dashForm ? ` Try ${highlight(dashForm)}.` : "";

	return ` A colon separates the workspace from the task name (workspace:task), so it cannot be part of a name.${tryDash}`;
}

export const Messages = {
	InvalidConfigureUsage: () => `configure function can only be called from the root workspace.`,
	ConfigFileLoadFailed: (filePath: string, reason: string) => `Failed to load config file ${highlight(filePath)}: ${reason}`,
	SpecifiedConfigFileNotFound: (filePath: string) => `Config file not found at ${highlight(filePath)}. Please check the path.`,
	InvalidWorkerConfig: (type: "min" | "max", value: string) =>
		`Invalid value for --${type}-workers. Expect to be an integer or a percentage (e.g., 50%). Got: ${highlight(value)}`,
	ConfigFileNotFound: (projectPath: string) =>
		`No ${CONFIG_FILE_PATTERN} found in ${highlight(projectPath)} directory or parent directories. Please use --config to specify a custom path.`,

	NoTasksAffected: (ref: string) => `No requested tasks were affected by changes since ${highlight(ref)}. Nothing to run.`,
	CycleDetected: (cyclePath: string) => `Cycle detected in task ${cyclePath}. Please resolve the cycle before executing tasks.`,
	DuplicatedTaskName: (taskName: string, workspaceId: string) =>
		`Task ${highlight(taskName)} already registered in workspace ${highlight(workspaceId)}`,
	NoTasksFound: () =>
		`No tasks were specified. Please specify one or more tasks to execute, or use the ${highlight("--list")} option to view available tasks.`,
	JsonIgnored: () =>
		`${highlight("--json")} only applies to --list, --list-workspaces, --dry-run, --graph, --explain, --doctor and task runs; it is ignored for this run.`,
	PassthroughArgsNotice: (args: string[], taskLabels: string[]) =>
		`Passing extra arguments [${sanitizeText(args.join(" "))}] to ${taskLabels.length} tasks: ${taskLabels.join(", ")}`,
	InvalidTaskName: (taskName: string, dashForm?: string) =>
		`Invalid task name: ${highlight(taskName)}. Task names must contain only letters, numbers, and dashes; start with a letter, and not end with a dash.${colonHint(taskName, dashForm)}`,
	UnknownTaskConfigKey: (taskName: string, key: string, suggestion: string | undefined) =>
		`Task ${highlight(taskName)} has an unknown configuration key ${highlight(key)}, which is ignored.` +
		`${suggestion ? ` Did you mean ${highlight(suggestion)}?` : ""}`,
	NothingLeftAfterExclude: (excluded: string[]) =>
		`Nothing to run: --exclude removed every requested task (${excluded.map(highlight).join(", ")}).` +
		(excluded.length > 1 ? ` --exclude takes every name that follows it, so write ${highlight("-x a,b")} and put the tasks first.` : ""),
	UnresolvedTaskWithSuggestions: (options: {
		suggestions: string;
		taskNameInput: string;
		targetWorkspaceId: string;
		fallbackWorkspaceId: string | undefined;
	}) =>
		`Task ${highlight(options.taskNameInput)} not found in ${highlight(options.targetWorkspaceId)}${options.fallbackWorkspaceId ? ` nor ${highlight(options.fallbackWorkspaceId)}` : ""} workspace. ${options.suggestions}`,

	UnresolvedTaskPattern: (options: { pattern: string; targetWorkspaceId: string; fallbackWorkspaceId: string | undefined }) =>
		`No task matching pattern ${highlight(options.pattern)} found in ${highlight(options.targetWorkspaceId)}${options.fallbackWorkspaceId ? ` nor ${highlight(options.fallbackWorkspaceId)}` : ""} workspace.`,
	UnresolvedDependency: (options: { requester: string; dependency: string; workspaceId: string; suggestions: string }) =>
		`Task ${highlight(options.requester)} depends on ${highlight(options.dependency)}, which is not registered in ${highlight(options.workspaceId)} workspace.${options.suggestions ? ` ${options.suggestions}` : ""}`,

	EmptyWorkspaceLabel: (workspaceId: string) => `Workspace ${highlight(workspaceId)} alias can not be empty.`,
	UnresolvedWorkspace: (workspaceInput: string, suggestions: string) => `Workspace ${highlight(workspaceInput)} not found. ${suggestions}`,
	WorkspaceNotFound: (workspaceInput: string, availableWorkspaces: string) =>
		`Workspace ${highlight(workspaceInput)} not found. Available workspaces: ${availableWorkspaces}.`,
	WorkspaceIdNotFound: (workspaceId: string, availableWorkspaces: string) =>
		`Workspace with id ${highlight(workspaceId)} not found. Available workspaces: ${availableWorkspaces}.`,
	AmbiguousWorkspace: (workspaceInput: string, candidates: string[]) =>
		`Workspace ${highlight(workspaceInput)} is ambiguous: it matches ${candidates.map(highlight).join(", ")}. Use the full workspace id.`,
	DuplicatedWorkspaceLabelWithOtherLabel: (workspaceId: string, workspaceLabel: string, duplicatedWorkspaceId: string) =>
		`Workspace ${highlight(workspaceId)} has a duplicated label ${highlight(workspaceLabel)} with workspace ${highlight(duplicatedWorkspaceId)}. Please check the alias configuration in the configuration file.`,
	DuplicatedWorkspaceLabelWithOtherId: (workspaceId: string, workspaceLabel: string, duplicatedWorkspaceId: string) =>
		`Workspace ${highlight(workspaceId)} has a label ${highlight(workspaceLabel)} that is the same as workspace ${highlight(duplicatedWorkspaceId)}'s id. Please check the alias configuration in the configuration file.`
};
