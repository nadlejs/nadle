/** Every JSON document a command prints, declared once for capabilities, the guide and the docs. */
interface JsonField {
	readonly name: string;
	/** `string`, `number`, `boolean`, `object`, a `[]` suffix for arrays, `|null` when it can be null. */
	readonly type: string;
	/** Absent from some documents. */
	readonly optional?: boolean;
	readonly description: string;
}

export interface JsonContract {
	readonly mode: string;
	/** The command line that produces the document. */
	readonly command: string;
	readonly description: string;
	/** A top-level object, or an array of objects. */
	readonly shape: "object" | "array";
	readonly fields: readonly JsonField[];
}

const field = (name: string, type: string, description: string): JsonField => ({ name, type, description });
const optionalField = (...args: Parameters<typeof field>): JsonField => ({ ...field(...args), optional: true });

export const JSON_CONTRACTS: readonly JsonContract[] = [
	{
		mode: "list",
		shape: "array",
		command: "nadle --list --json",
		description: "One object per task.",
		fields: [
			field("name", "string", "Task name without its workspace."),
			field("label", "string", "Task label, qualified by its workspace when not in the root."),
			field("group", "string|null", "Group shown by --list."),
			field("workspace", "string", "Id of the workspace that declares the task."),
			field("description", "string|null", "Task description."),
			field("dependsOn", "string[]", "Declared dependencies."),
			field("inputs", "string[]", "Declared inputs as `<type>: <pattern>`."),
			field("outputs", "string[]", "Declared outputs as `<type>: <pattern>`.")
		]
	},
	{
		shape: "array",
		mode: "list-workspaces",
		description: "One object per workspace.",
		command: "nadle --list-workspaces --json",
		fields: [
			field("id", "string", "Workspace id."),
			field("label", "string", "Workspace label, empty for the root."),
			field("parent", "string|null", "Id of the nearest enclosing workspace, null for the root.")
		]
	},
	{
		mode: "dry-run",
		shape: "object",
		command: "nadle <tasks> --dry-run --json",
		description: "The ordered plan of tasks that would run.",
		fields: [
			field("plan", "object[]", "Ordered entries, each with id, label, implicitDependencies and args."),
			optionalField("since", "object", "With --since: the git ref and the tasks it selected or dropped.")
		]
	},
	{
		mode: "graph",
		shape: "object",
		command: "nadle <tasks> --graph --json",
		description: "The dependency graph of the requested tasks.",
		fields: [
			field("roots", "string[]", "Ids of the requested tasks."),
			field("nodes", "object[]", "Each node has id, label, dependencies and implicitDependencies.")
		]
	},
	{
		mode: "explain",
		shape: "object",
		command: "nadle --explain <task> --json",
		description: "Why one task runs and what it depends on.",
		fields: [
			field("label", "string", "Task label."),
			field("requestedDirectly", "boolean", "True when the command line names the task."),
			field("pullPaths", "string[][]", "Chains of tasks that pull this task in."),
			field("dependents", "string[]", "Labels of tasks that depend on it."),
			field("dependencies", "string[]", "Labels of its direct dependencies."),
			field("transitiveDependencies", "string[]", "Labels of all its dependencies."),
			field("inputs", "string[]", "Declared inputs."),
			field("cachingEnabled", "boolean", "Whether the task is cached.")
		]
	},
	{
		mode: "doctor",
		shape: "object",
		command: "nadle --doctor --json",
		description: "Health checks of the project, config and cache.",
		fields: [
			field("checks", "object[]", "Each check has status, message and, for a task, task and suggestions; a missing input shared by tasks has tasks."),
			field("summary", "object", "Counts: checks, warnings, errors.")
		]
	},
	{
		mode: "error",
		shape: "object",
		command: "nadle <failing command> --json",
		description: "The failure record, one line on stderr (not stdout) when a command fails under --json or --reporter agent.",
		fields: [
			field("status", "string", 'Always "error".'),
			field("code", "string", "Stable UPPER_SNAKE failure kind, alias of errorType."),
			field("errorCode", "number", "The process exit code."),
			field("errorType", "string", "The error category name."),
			field("message", "string", "The error message without styling."),
			field("hint", "string", "One runnable command to recover or learn more."),
			field("context", "object", "The failing input: field, observed, allowed, expected, task, file; may be empty."),
			optionalField("task", "string", "Label of the task that failed."),
			optionalField("file", "string", "Config file that failed to load."),
			optionalField("line", "number", "Line in file."),
			optionalField("suggestions", "string[]", "Close task names."),
			optionalField("failed", "object[]", "When 2+ tasks failed: each with task and repro.")
		]
	},
	{
		mode: "run",
		shape: "object",
		command: "nadle <tasks> --json",
		description: "The result of a run; task output and status lines go to stderr.",
		fields: [
			field("version", "number", "Schema version of this document."),
			field("success", "boolean", "True when the run succeeded."),
			field("exitCode", "number", "The process exit code."),
			field("durationMs", "number", "Wall-clock duration of the run."),
			field("totals", "object", "Task counts per status, plus scheduled."),
			field("tasks", "object[]", "Each task has id, label, status, durationMs, cache and, on failure, error."),
			optionalField("summary", "object", "With --summary on success: criticalPath and hotspots.")
		]
	}
];

type Schema = Record<string, unknown>;

function typeSchema(type: string): Schema {
	if (type.endsWith("[]")) {
		return { type: "array", items: typeSchema(type.slice(0, -2)) };
	}

	return type.endsWith("|null") ? { type: [type.slice(0, -"|null".length), "null"] } : { type };
}

/** The JSON Schema of a contract's document, derived from its fields. */
export function toJsonSchema(contract: JsonContract): Schema {
	const object = {
		type: "object",
		required: contract.fields.filter(({ optional }) => !optional).map(({ name }) => name),
		properties: Object.fromEntries(contract.fields.map(({ name, type }) => [name, typeSchema(type)]))
	};

	return contract.shape === "array" ? { type: "array", items: object } : object;
}
