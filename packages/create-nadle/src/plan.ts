import type { ScriptFate, ScriptEntry, PackageManager } from "./types.js";
import { parseCommand, detectTaskType, extractCrossEnv } from "./migrate.js";

const SHELL_SYNTAX: Array<[RegExp, string]> = [
	[/\|\|/, "uses the || operator"],
	[/\|/, "uses a pipe"],
	[/;/, "uses the ; operator"],
	[/&/, "uses & (background job or chain)"],
	[/[<>]/, "redirects input or output"],
	[/[$`]/, "uses variable or command substitution"],
	[/["'\\]/, "uses quoting or escapes"],
	[/[*?[\]{}~]/, "uses a glob or shell expansion"],
	[/[()!#]/, "uses shell syntax"]
];

const RUN_SCRIPT_PATTERN = /^(?:npm|pnpm|yarn)\s+run(?:-script)?\s+(\S+)$/;
const RUN_ALL_PATTERN = /^(?:run-s|run-p|npm-run-all)(?:\s+(.*))?$/;
const RUN_ALL_MODES = new Set(["-s", "-p", "--serial", "--sequential", "--parallel"]);
const INLINE_ENV_PATTERN = /^[A-Za-z_]\w*=/;

type Analysis = { kind: "wrap"; reason: string } | { tail?: string; kind: "native"; deps: string[] };

function findShellSyntax(part: string): string | undefined {
	return SHELL_SYNTAX.find(([pattern]) => pattern.test(part))?.[1];
}

/** Script names a part runs: `npm run a`, `run-s a b`, `npm-run-all -s a b`; a string is a reason to wrap. */
function scriptRefs(part: string): string[] | string | undefined {
	const single = RUN_SCRIPT_PATTERN.exec(part)?.[1];

	if (single !== undefined) {
		return [single];
	}

	const runAll = RUN_ALL_PATTERN.exec(part);

	if (!runAll) {
		return undefined;
	}

	const tokens = (runAll[1] ?? "").split(/\s+/).filter(Boolean);
	const flags = tokens.filter((token) => token.startsWith("-"));
	const names = tokens.filter((token) => !token.startsWith("-"));

	if (names.length === 0 || flags.some((flag) => !RUN_ALL_MODES.has(flag)) || new Set(flags).size > 1) {
		return "uses run-all options or patterns that nadle cannot express";
	}

	return names;
}

function analyzeCommand(name: string, command: string, scriptNames: Set<string>): Analysis {
	const parts = command.split("&&").map((part) => part.trim());
	const deps: string[] = [];
	let tail: string | undefined;

	for (const part of parts) {
		const reason = part === "" ? "has an empty command" : findShellSyntax(part);

		if (reason) {
			return { reason, kind: "wrap" };
		}

		if (INLINE_ENV_PATTERN.test(extractCrossEnv(part).cmd)) {
			return { kind: "wrap", reason: "sets environment variables inline" };
		}

		const refs = scriptRefs(part);

		if (typeof refs === "string") {
			return { kind: "wrap", reason: refs };
		}

		if (refs && tail !== undefined) {
			return { kind: "wrap", reason: "runs a command before another script" };
		}

		if (refs) {
			const unknown = refs.find((dep) => dep === name || !scriptNames.has(dep));

			if (unknown !== undefined) {
				return {
					kind: "wrap",
					reason: `calls script "${unknown}", which does not exist here`
				};
			}

			deps.push(...refs);
		} else if (tail === undefined) {
			tail = part;
		} else {
			return { kind: "wrap", reason: "chains several commands" };
		}
	}

	return { deps, tail, kind: "native" };
}

function wrapScript(entry: ScriptEntry, pm: PackageManager): void {
	entry.dependsOn = [];
	entry.envVars = {};
	entry.parsedArgs = ["run", entry.name];
	entry.taskType = pm === "yarn" || pm === "bun" ? "ExecTask" : pm === "pnpm" ? "PnpmTask" : "NpmTask";
	entry.parsedCommand = pm;
}

function applyTail(entry: ScriptEntry, tail: string, pm: PackageManager): string | undefined {
	const { cmd, args, envVars } = parseCommand(tail);

	entry.envVars = envVars;
	entry.parsedCommand = cmd;
	entry.taskType = detectTaskType(tail, pm);
	entry.parsedArgs = args;

	if (entry.taskType !== "DeleteTask") {
		return undefined;
	}

	const paths = cmd === "rm" ? args.filter((arg) => arg !== "-rf" && arg !== "-fr") : args;

	if (paths.length === 0 || paths.some((path) => path.startsWith("-"))) {
		return "uses delete options the delete task does not take";
	}

	entry.parsedArgs = paths;

	return undefined;
}

function describeTask(entry: ScriptEntry): string {
	return entry.taskType === "aggregate" ? "dependsOn only" : entry.taskType;
}

function isPostHook(entry: ScriptEntry, names: Set<string>): boolean {
	return entry.category === "pre-post" && !isPreHook(entry, names);
}

function isPreHook(entry: ScriptEntry, names: Set<string>): boolean {
	return entry.category === "pre-post" && entry.name.startsWith("pre") && names.has(entry.name.slice(3));
}

function skipReason(entry: ScriptEntry, names: Set<string>): string {
	if (entry.category === "lifecycle") {
		return "lifecycle script, stays in package.json";
	}

	if (entry.category === "long-running") {
		return "long-running script, stays in package.json";
	}

	if (entry.category === "release") {
		return "publish, release or deploy script, stays in package.json";
	}

	if (isPostHook(entry, names)) {
		return "post hooks have no nadle equivalent, stays in package.json";
	}

	return "not selected";
}

export interface MigrationPlan {
	fates: ScriptFate[];
	tasks: ScriptEntry[];
}

/** Wrap every script, lifecycle and long-running ones included, and convert nothing. */
export function planWrapAll(all: ScriptEntry[], pm: PackageManager): MigrationPlan {
	const tasks = all.map((entry) => ({ ...entry }));

	for (const entry of tasks) {
		wrapScript(entry, pm);
	}

	const fates = tasks.map((entry): ScriptFate => ({
		status: "wrapped",
		script: entry.name,
		taskName: entry.nadleTaskName,
		detail: `${entry.parsedCommand} run ${entry.name}`
	}));

	return { fates, tasks };
}

/** Decide, per script, whether it converts to a native task, a dependsOn, a wrapper or is skipped. */
export function planScripts(all: ScriptEntry[], selected: ScriptEntry[], pm: PackageManager): MigrationPlan {
	const names = new Set(all.map((entry) => entry.name));
	const candidates = selected.filter((entry) => !isPostHook(entry, names)).map((entry) => ({ ...entry }));
	const byName = new Map(candidates.map((entry) => [entry.name, entry]));
	const notes = new Map<string, string>();
	const wrapped = new Set<string>();

	for (const entry of candidates) {
		const analysis = analyzeCommand(entry.name, entry.command, names);
		let reason = analysis.kind === "wrap" ? analysis.reason : undefined;

		if (analysis.kind === "native") {
			const missing = analysis.deps.find((dep) => !byName.has(dep));

			entry.dependsOn = analysis.deps.map((dep) => byName.get(dep)?.nadleTaskName ?? dep);
			entry.taskType = "aggregate";
			reason =
				missing === undefined
					? analysis.tail === undefined
						? undefined
						: applyTail(entry, analysis.tail, pm)
					: `depends on script "${missing}", which is not migrated`;
		}

		if (reason !== undefined) {
			wrapScript(entry, pm);
			wrapped.add(entry.name);
			notes.set(entry.name, reason);
		}
	}

	for (const hook of candidates.filter((entry) => isPreHook(entry, names))) {
		const base = byName.get(hook.name.slice(3));

		if (!base) {
			continue;
		}

		if (wrapped.has(base.name)) {
			notes.set(hook.name, `not linked to "${base.name}": it is wrapped and runs through the package manager`);
		} else {
			base.dependsOn = [hook.nadleTaskName, ...base.dependsOn];
		}
	}

	const fates = all.map((entry): ScriptFate => {
		const planned = byName.get(entry.name);

		if (!planned) {
			return {
				status: "skipped",
				script: entry.name,
				detail: skipReason(entry, names)
			};
		}

		const note = notes.get(entry.name);
		const status = wrapped.has(entry.name) ? "wrapped" : "converted";
		const how = status === "wrapped" ? `${planned.parsedCommand} run ${entry.name}` : describeTask(planned);

		return {
			status,
			script: entry.name,
			taskName: planned.nadleTaskName,
			detail: note === undefined ? how : `${how}: ${note}`
		};
	});

	return { fates, tasks: candidates };
}
