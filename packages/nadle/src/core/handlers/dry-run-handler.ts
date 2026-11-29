import c from "tinyrainbow";

import { BaseHandler } from "./base-handler.js";
import { Messages } from "../utilities/messages.js";
import { stringify } from "../utilities/stringify.js";
import { ResolvedTask } from "../interfaces/resolved-task.js";
import { formatSinceReason, describeSinceWorkspaces } from "../reporting/since-report.js";

export class DryRunHandler extends BaseHandler {
	public readonly name = "dry-run";
	public readonly description = "Prints the execution plan without running tasks.";

	public canHandle(): boolean {
		return this.context.options.dryRun;
	}

	public async handle() {
		if (this.context.options.json) {
			this.context.logger.log(stringify(await this.toJson()));

			return;
		}

		if (this.context.options.tasks.length === 0) {
			this.context.logger.log(Messages.NoTasksFound());

			return;
		}

		const roots = await this.requestedRoots();

		if (this.since !== undefined && roots.length === 0) {
			this.context.logger.log(Messages.NoTasksAffected(this.since));

			return;
		}

		const scheduler = this.context.taskScheduler.init(roots);
		const taskIds = scheduler.getExecutionPlan();

		this.logSinceReport(taskIds);
		this.context.logger.log(c.bold("Execution plan:"));

		const { passthroughArgs } = this.context.options;
		const requestedTaskIds = new Set(this.context.options.tasks.map(ResolvedTask.getId));

		for (const taskId of taskIds) {
			const label = this.context.taskRegistry.getTaskById(taskId).label;
			const implicitDeps = scheduler.getImplicitDeps(taskId);
			const argsSuffix = passthroughArgs.length > 0 && requestedTaskIds.has(taskId) ? c.dim(` (args: ${passthroughArgs.join(" ")})`) : "";
			const suffix =
				implicitDeps.length > 0
					? c.dim(` (after ${implicitDeps.map((d) => this.context.taskRegistry.getTaskById(d).label).join(", ")} — implicit)`)
					: "";
			this.context.logger.log(`${c.yellow(">")} Task ${c.bold(label)}${argsSuffix}${suffix}`);
		}
	}

	private async toJson() {
		const roots = this.context.options.tasks.length === 0 ? [] : await this.requestedRoots();

		if (roots.length === 0) {
			return { plan: [], ...this.sinceJson([]) };
		}

		const scheduler = this.context.taskScheduler.init(roots);
		const { passthroughArgs } = this.context.options;
		const requestedTaskIds = new Set(this.context.options.tasks.map(ResolvedTask.getId));

		const plan = scheduler.getExecutionPlan().map((taskId) => ({
			id: taskId,
			implicitDependencies: scheduler.getImplicitDeps(taskId),
			args: requestedTaskIds.has(taskId) ? passthroughArgs : [],
			label: this.context.taskRegistry.getTaskById(taskId).label
		}));

		return { plan, ...this.sinceJson(plan.map(({ id }) => id)) };
	}

	private sinceEntries(taskIds: readonly string[]) {
		const workspaceIds = taskIds.map((taskId) => this.context.taskRegistry.getTaskById(taskId).workspaceId);

		return describeSinceWorkspaces(workspaceIds, this.sinceReasons);
	}

	private sinceJson(taskIds: readonly string[]) {
		if (this.since === undefined) {
			return {};
		}

		const { sinceDependents } = this.context.options;

		return { since: { ref: this.since, includeDependents: sinceDependents, workspaces: this.sinceEntries(taskIds) } };
	}

	private logSinceReport(taskIds: readonly string[]): void {
		if (this.since === undefined) {
			return;
		}

		const { sinceDependents } = this.context.options;

		this.context.logger.log(c.bold(`Changes since ${this.since}`) + (sinceDependents ? c.dim(" (including dependents)") : ""));

		for (const entry of this.sinceEntries(taskIds)) {
			this.context.logger.log(`  ${c.bold(entry.workspace)}: ${formatSinceReason(entry)}`);
		}

		this.context.logger.log("");
	}
}
