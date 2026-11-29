import { BaseHandler } from "./base-handler.js";
import { Messages } from "../utilities/messages.js";
import { stringify } from "../utilities/stringify.js";
import { type TaskGraph, renderTaskGraph } from "../reporting/task-graph.js";

export class GraphHandler extends BaseHandler {
	public readonly name = "graph";
	public readonly description = "Prints the task dependency graph without running tasks.";

	public canHandle(): boolean {
		return this.context.options.graph !== undefined;
	}

	public async handle(): Promise<void> {
		if (this.context.options.tasks.length === 0) {
			if (this.context.options.json) {
				this.context.logger.log(stringify({ roots: [], nodes: [] }));
			} else {
				this.context.logger.log(Messages.NoTasksFound());
			}

			return;
		}

		const roots = await this.requestedRoots();

		if (this.since !== undefined && roots.length === 0) {
			this.context.logger.log(this.context.options.json ? stringify({ roots: [], nodes: [] }) : Messages.NoTasksAffected(this.since));

			return;
		}

		const scheduler = this.context.taskScheduler.init(roots);

		const nodes: TaskGraph.Node[] = scheduler.scheduledTask.map((taskId) => ({
			id: taskId,
			implicitDependencies: scheduler.getImplicitDeps(taskId),
			label: this.context.taskRegistry.getTaskById(taskId).label,
			dependencies: [...scheduler.getDirectDependencies(taskId)]
		}));

		if (this.context.options.json) {
			this.context.logger.log(stringify({ roots, nodes }));

			return;
		}

		this.context.logger.log(renderTaskGraph({ roots, nodes, format: this.context.options.graph ?? "tree" }));
	}
}
