import { getAllWorkspaces } from "@nadle/project-resolver";

import { type ExecutionContext } from "../context.js";
import { type Awaitable } from "../utilities/types.js";
import { type Handler } from "../interfaces/handler.js";
import { ResolvedTask } from "../interfaces/resolved-task.js";
import { getChangedFiles, computeAffectedTasks } from "../engine/affected.js";

export abstract class BaseHandler implements Handler {
	public constructor(protected readonly context: ExecutionContext) {}

	public abstract readonly name: string;
	public abstract readonly description: string;

	public abstract canHandle(): boolean;
	public abstract handle(...args: unknown[]): Awaitable<void>;

	protected get since(): string | undefined {
		const { since } = this.context.options;

		return since === undefined || since === "" ? undefined : since;
	}

	/** The requested task ids, narrowed by `--since` when given. */
	protected async requestedRoots(): Promise<string[]> {
		const roots = this.context.options.tasks.map(ResolvedTask.getId);

		return this.since === undefined ? roots : this.filterAffected(roots, this.since);
	}

	/** Narrows the requested roots to those affected by `--since`, so every handler plans the same set. */
	protected async filterAffected(roots: string[], since: string): Promise<string[]> {
		const { project } = this.context.options;
		const scheduler = this.context.taskScheduler.init(roots);

		const changedFiles = await getChangedFiles(since, project.rootWorkspace.absolutePath);

		const workspaceDirs = new Map(getAllWorkspaces(project).map((workspace) => [workspace.id, workspace.absolutePath]));

		return computeAffectedTasks({
			changedFiles,
			workspaceDirs,
			scheduledTasks: scheduler.scheduledTask,
			getTransitiveDependencies: (taskId) => scheduler.getTransitiveDependencies(taskId),
			getWorkspaceId: (taskId) => this.context.taskRegistry.getTaskById(taskId).workspaceId
		});
	}
}
