import { highlight } from "../utilities/utils.js";
import { Messages } from "../utilities/messages.js";
import { EnsureMap } from "../utilities/ensure-map.js";
import { RIGHT_ARROW } from "../utilities/constants.js";
import { MaybeArray } from "../utilities/maybe-array.js";
import { ResolvedTask } from "../interfaces/resolved-task.js";
import { hasFailureInClosure } from "./failure-classifier.js";
import { type SchedulerDependencies } from "./scheduler-types.js";
import { type TaskIdentifier } from "../models/task-identifier.js";
import { CyclicDependencyError } from "../utilities/nadle-error.js";
import { resolveImplicitDependencies } from "./implicit-dependency-resolver.js";

export class TaskScheduler {
	private readonly dependentsGraph = new EnsureMap<TaskIdentifier, Set<TaskIdentifier>>(() => new Set());
	private readonly dependencyGraph = new EnsureMap<TaskIdentifier, Set<TaskIdentifier>>(() => new Set());
	private readonly transitiveDependencyGraph = new EnsureMap<TaskIdentifier, Set<TaskIdentifier>>(() => new Set());
	private readonly indegree = new EnsureMap<TaskIdentifier, number>(() => 0);
	private readonly readyTasks = new Set<TaskIdentifier>();
	private readonly settledTaskIds = new Set<TaskIdentifier>();
	private readonly failedTaskIds = new Set<TaskIdentifier>();
	private readonly implicitEdges = new Set<string>();
	private readonly rootAggregationDeps = new Map<TaskIdentifier, Set<TaskIdentifier>>();
	private taskIds: TaskIdentifier[] = [];
	private excludedTaskIds = new Set<TaskIdentifier>();
	/**
	 * Cursor into `taskIds` for the sequential walk, or -1 when there is no current
	 * main task. A position, not an id: the same task id can be requested twice
	 * (`nadle build build`), and advancing by looking the id up would park on the
	 * first occurrence forever. The cursor bounds the walk by `taskIds.length`.
	 */
	private mainTaskIndex = -1;

	public constructor(private readonly deps: SchedulerDependencies) {}

	private get mainTaskId(): TaskIdentifier | undefined {
		return this.mainTaskIndex >= 0 ? this.taskIds[this.mainTaskIndex] : undefined;
	}

	public init(taskIds: string[] = this.deps.options.tasks.map(({ taskId }) => taskId)): this {
		this.reset();
		this.excludedTaskIds = new Set(this.deps.options.excludedTasks.map(ResolvedTask.getId));
		this.taskIds = this.expandWorkspaceTasks(taskIds);
		this.taskIds.forEach((taskId) => this.analyze(taskId));
		this.taskIds.forEach((taskId) => this.detectCycle(taskId, [taskId]));
		this.deps.logger.debug({ tag: "Scheduler" }, `transitiveDependencyGraph`, this.transitiveDependencyGraph);
		this.deps.logger.debug({ tag: "Scheduler" }, `dependencyGraph`, this.dependencyGraph);

		if (!this.deps.options.parallel && this.taskIds.length > 0) {
			this.mainTaskIndex = 0;
		}

		return this;
	}

	// Clear all derived graph state so init() is idempotent — re-initializing (the
	// watch loop, or the --since pre-pass) starts from a clean graph rather than
	// accumulating edges or stale indegree values from a previous init.
	private reset(): void {
		this.dependentsGraph.clear();
		this.dependencyGraph.clear();
		this.transitiveDependencyGraph.clear();
		this.indegree.clear();
		this.readyTasks.clear();
		this.settledTaskIds.clear();
		this.failedTaskIds.clear();
		this.implicitEdges.clear();
		this.rootAggregationDeps.clear();
		this.mainTaskIndex = -1;
	}

	private expandWorkspaceTasks(taskIds: string[]): string[] {
		const expandedTaskIds: string[] = [];

		for (const taskId of taskIds) {
			expandedTaskIds.push(taskId);
			const { name, workspaceId } = this.deps.getTaskById(taskId);

			if (!this.deps.isRootWorkspace(workspaceId)) {
				continue;
			}

			const childTaskIds = new Set<TaskIdentifier>();

			for (const sameNameTask of this.deps.getTasksByName(name)) {
				if (!taskIds.includes(sameNameTask.id) && !this.excludedTaskIds.has(sameNameTask.id)) {
					expandedTaskIds.push(sameNameTask.id);
					childTaskIds.add(sameNameTask.id);
				}
			}

			if (childTaskIds.size > 0 && this.deps.options.implicitDependencies) {
				this.rootAggregationDeps.set(taskId, childTaskIds);
			}
		}

		return expandedTaskIds;
	}

	private detectCycle(taskId: string, paths: string[]) {
		for (const dependency of this.dependencyGraph.get(taskId)) {
			const startIndex = paths.indexOf(dependency);

			if (startIndex !== -1) {
				const message = Messages.CycleDetected([...paths.slice(startIndex), dependency].map(highlight).join(` ${RIGHT_ARROW} `));
				throw new CyclicDependencyError(message);
			}

			this.detectCycle(dependency, [...paths, dependency]);
		}
	}

	private analyze(taskId: string): void {
		if (this.dependencyGraph.has(taskId)) {
			return;
		}

		const { label, workspaceId, configResolver } = this.deps.getTaskById(taskId);
		const dependencies = new Set(
			MaybeArray.toArray(configResolver().dependsOn ?? [])
				.map((input) => this.deps.parseTaskRef(input, workspaceId, label))
				.filter((id) => !this.excludedTaskIds.has(id))
		);

		if (this.deps.options.implicitDependencies) {
			this.addImplicitDeps(taskId, dependencies);
		}

		this.dependencyGraph.set(taskId, dependencies);
		this.indegree.set(taskId, dependencies.size);
		this.transitiveDependencyGraph.set(taskId, new Set<string>(dependencies));

		for (const dependency of dependencies) {
			this.dependentsGraph.update(dependency, (s) => s.add(taskId));
			this.analyze(dependency);
			this.transitiveDependencyGraph.update(taskId, (current) => {
				this.transitiveDependencyGraph.get(dependency).forEach((d) => current.add(d));

				return current;
			});
		}
	}

	private addImplicitDeps(taskId: string, dependencies: Set<string>): void {
		const { name, workspaceId, configResolver } = this.deps.getTaskById(taskId);

		const resolverDeps = {
			logger: this.deps.logger,
			excludedTaskIds: this.excludedTaskIds,
			getTasksByName: (n: string) => this.deps.getTasksByName(n),
			getWorkspaceDependencies: (id: string) => this.deps.getWorkspaceDependencies(id)
		};
		// A task-level opt-out drops only the workspace-derived edges; root aggregation stays.
		const workspaceEdges = configResolver().implicitDependencies === false ? [] : resolveImplicitDependencies(name, workspaceId, resolverDeps);

		for (const dep of workspaceEdges) {
			if (!dependencies.has(dep)) {
				this.implicitEdges.add(`${dep}->${taskId}`);
			}

			dependencies.add(dep);
		}

		for (const childId of this.rootAggregationDeps.get(taskId) ?? []) {
			if (!this.excludedTaskIds.has(childId)) {
				if (!dependencies.has(childId)) {
					this.implicitEdges.add(`${childId}->${taskId}`);
				}

				dependencies.add(childId);
			}
		}
	}

	public get scheduledTask(): string[] {
		return Array.from(this.dependencyGraph.keys());
	}

	public getDirectDependencies(taskId: TaskIdentifier): ReadonlySet<TaskIdentifier> {
		return this.dependencyGraph.get(taskId);
	}

	public getImplicitDeps(taskId: TaskIdentifier): TaskIdentifier[] {
		return [...this.dependencyGraph.get(taskId)].filter((dep) => this.implicitEdges.has(`${dep}->${taskId}`));
	}

	public getTransitiveDependencies(taskId: TaskIdentifier): ReadonlySet<TaskIdentifier> {
		return this.transitiveDependencyGraph.get(taskId);
	}

	private getIndegreeEntries() {
		if (!this.mainTaskId) {
			return this.indegree.entries();
		}

		const rootId = this.mainTaskId;

		return new Map(
			Array.from(this.indegree.entries()).filter(([taskId]) => taskId === rootId || this.transitiveDependencyGraph.get(rootId)?.has(taskId))
		);
	}

	public markFailed(taskId: TaskIdentifier): void {
		this.failedTaskIds.add(taskId);
	}

	// Settles without admitting dependents: a terminated task must not advance the walk on
	// another task's behalf, but it must stop reading as in flight.
	public markCanceled(taskId: TaskIdentifier): void {
		this.settledTaskIds.add(taskId);
	}

	private isAdmissible(taskId: TaskIdentifier): boolean {
		return !hasFailureInClosure(taskId, this.failedTaskIds, (id) => this.transitiveDependencyGraph.get(id));
	}

	private isCurrentTreeExhausted(nextReadyTasks: ReadonlySet<TaskIdentifier>): boolean {
		return this.mainTaskId !== undefined && nextReadyTasks.size === 0 && !this.canProgressInCurrentTree();
	}

	private canProgressInCurrentTree(): boolean {
		for (const [taskId, indegree] of this.getIndegreeEntries()) {
			const isRunning = this.readyTasks.has(taskId) && !this.settledTaskIds.has(taskId) && !this.failedTaskIds.has(taskId);
			const isPendingAdmission = indegree === 0 && !this.readyTasks.has(taskId) && this.isAdmissible(taskId);

			if (isRunning || isPendingAdmission) {
				return true;
			}
		}

		return false;
	}

	private isBelongToRootTaskTree(taskId: string): boolean {
		if (!this.mainTaskId || taskId === this.mainTaskId) {
			return true;
		}

		return this.transitiveDependencyGraph.get(this.mainTaskId).has(taskId);
	}

	private admitDependents(doneTaskId: TaskIdentifier): Set<TaskIdentifier> {
		const nextReadyTasks = new Set<TaskIdentifier>();

		for (const dependentTask of this.dependentsGraph.get(doneTaskId)) {
			if (this.readyTasks.has(dependentTask)) {
				continue;
			}

			let indegree = this.indegree.get(dependentTask);

			if (indegree === 0) {
				throw new Error(`Incorrect state. Expect ${dependentTask} to have indegree > 0`);
			}

			this.indegree.set(dependentTask, --indegree);

			if (indegree === 0 && this.isBelongToRootTaskTree(dependentTask) && this.isAdmissible(dependentTask)) {
				nextReadyTasks.add(dependentTask);
				this.readyTasks.add(dependentTask);
			}
		}

		return nextReadyTasks;
	}

	public getReadyTasks(doneTaskId?: string): Set<string> {
		this.deps.logger.debug({ tag: "Scheduler" }, `runningRoot = ${this.mainTaskId}, doneTaskId = ${doneTaskId}`);

		if (doneTaskId === undefined) {
			return this.getInitialReadyTasksAcrossMainTasks();
		}

		this.settledTaskIds.add(doneTaskId);

		const nextReadyTasks = this.admitDependents(doneTaskId);

		if (this.isCurrentTreeExhausted(nextReadyTasks)) {
			if (!this.moveToNextMainTask()) {
				return new Set<string>();
			}

			return this.getReadyTasks();
		}

		if (doneTaskId === this.mainTaskId) {
			if (!this.moveToNextMainTask()) {
				return new Set<string>();
			}

			return this.getReadyTasks();
		}

		this.deps.logger.debug({ tag: "Scheduler" }, `Next tasks = ${Array.from(nextReadyTasks).join(",")}`);

		return nextReadyTasks;
	}

	/**
	 * Walks forward through the sequential main-task list until a tree yields work.
	 * Under --continue a main task can be entirely inadmissible (a failure in its
	 * closure); without this the run would stop there instead of reaching the later,
	 * unaffected trees. In parallel mode there is no main task and this is one pass.
	 */
	private getInitialReadyTasksAcrossMainTasks(): Set<TaskIdentifier> {
		let nextReadyTasks = this.getInitialReadyTasks();

		while (nextReadyTasks.size === 0 && this.mainTaskId !== undefined && this.moveToNextMainTask()) {
			nextReadyTasks = this.getInitialReadyTasks();
		}

		return nextReadyTasks;
	}

	private getInitialReadyTasks() {
		const nextReadyTasks = new Set<string>();

		for (const [taskId, indegree] of this.getIndegreeEntries()) {
			this.deps.logger.debug({ tag: "Scheduler" }, `taskId = ${taskId}, indegree = ${indegree}`);

			if (indegree === 0 && !this.readyTasks.has(taskId) && this.isAdmissible(taskId)) {
				nextReadyTasks.add(taskId);
				this.readyTasks.add(taskId);
			}
		}

		this.deps.logger.debug({ tag: "Scheduler" }, `Next tasks = ${Array.from(nextReadyTasks).join(",")}`);

		return nextReadyTasks;
	}

	// Advances the cursor by one position. Returns the new main task id, or undefined
	// once the list is exhausted — which also stops the walk in
	// getInitialReadyTasksAcrossMainTasks after at most taskIds.length steps.
	private moveToNextMainTask(): TaskIdentifier | undefined {
		if (this.mainTaskIndex < 0 || this.mainTaskIndex >= this.taskIds.length) {
			this.mainTaskIndex = -1;

			return undefined;
		}

		this.mainTaskIndex += 1;

		if (this.mainTaskIndex >= this.taskIds.length) {
			this.mainTaskIndex = -1;
		}

		return this.mainTaskId;
	}

	public getExecutionPlan(taskId?: TaskIdentifier): TaskIdentifier[] {
		const readyTaskIds = Array.from(this.getReadyTasks(taskId));

		for (const readyTaskId of readyTaskIds) {
			readyTaskIds.push(...this.getExecutionPlan(readyTaskId));
		}

		return readyTaskIds;
	}
}
