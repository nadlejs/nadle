import { highlight } from "../utilities/utils.js";
import { Messages } from "../utilities/messages.js";
import { type ExecutionContext } from "../context.js";
import { RIGHT_ARROW } from "../utilities/constants.js";
import { MaybeArray } from "../utilities/maybe-array.js";
import { TaskNotFoundError } from "../utilities/nadle-error.js";

export interface Finding {
	/** The task the finding is about, when it concerns one. */
	task?: string;
	message: string;
	/** The tasks the finding is about, when it concerns several (one finding per shared cause). */
	tasks?: readonly string[];
	suggestions?: readonly string[];
	status: "ok" | "warning" | "error";
}

/** Every declared dependency must name a registered task, and the declared graph must be acyclic. */
export function checkTaskGraph(context: ExecutionContext): Finding[] {
	const findings: Finding[] = [];
	const edges = new Map<string, string[]>();

	for (const task of context.taskRegistry.tasks) {
		const resolved: string[] = [];

		for (const input of MaybeArray.toArray(task.configResolver().dependsOn ?? [])) {
			try {
				resolved.push(context.taskRegistry.parse(input, task.workspaceId, task.label));
			} catch (error) {
				if (!(error instanceof TaskNotFoundError)) {
					throw error;
				}

				findings.push({ status: "error", task: task.label, message: error.message, suggestions: error.suggestions });
			}
		}

		edges.set(task.id, resolved);
	}

	for (const cycle of findCycles(edges)) {
		const labels = cycle.map((id) => context.taskRegistry.getTaskById(id).label);

		findings.push({
			status: "error",
			task: labels[0],
			message: Messages.CycleDetected(labels.map(highlight).join(` ${RIGHT_ARROW} `))
		});
	}

	return findings;
}

function findCycles(edges: ReadonlyMap<string, readonly string[]>): string[][] {
	const cycles = new Map<string, string[]>();
	const settled = new Set<string>();

	const visit = (id: string, path: string[]): void => {
		const start = path.indexOf(id);

		if (start !== -1) {
			const cycle = path.slice(start);
			cycles.set([...cycle].sort().join(","), [...cycle, id]);

			return;
		}

		if (settled.has(id)) {
			return;
		}

		for (const next of edges.get(id) ?? []) {
			visit(next, [...path, id]);
		}

		settled.add(id);
	};

	for (const id of edges.keys()) {
		visit(id, []);
	}

	return [...cycles.values()];
}
