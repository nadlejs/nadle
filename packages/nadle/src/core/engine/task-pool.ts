import Process from "node:process";

import { type Nadle } from "../nadle.js";
import { type ExecutionContext } from "../context.js";
import { terminateChildren } from "./child-processes.js";
import { shouldColor } from "../utilities/color-policy.js";
import { TaskStatus } from "../interfaces/registered-task.js";
import { type TaskIdentifier } from "../models/task-identifier.js";
import { PoolExecutor, type Executor, InlineExecutor } from "./executor.js";
import { NadleError, TaskExecutionError } from "../utilities/nadle-error.js";
import { type Notifier, type WorkerParams, type WorkerMessage } from "./worker.js";

// It seems this is the error message thrown by TinyPool when a worker is terminated
// See: https://github.com/tinylibs/tinypool/blob/main/src/index.ts#L438
const TERMINATING_WORKER_ERROR = "Terminating worker thread";

function toTaskExecutionError(error: unknown, label: string): NadleError {
	if (error instanceof NadleError) {
		return error;
	}

	const message = error instanceof Error ? error.message : String(error);

	return new TaskExecutionError(`Task ${label} failed: ${message}`, { task: label, cause: error });
}

const CHILD_STOP_GRACE_MS = 5000;

export class TaskPool {
	private readonly executor: Executor;
	private readonly failures: NadleError[] = [];
	private readonly outputFingerprints = new Map<TaskIdentifier, string>();

	public constructor(
		private readonly context: ExecutionContext,
		private readonly getNextReadyTasks: (taskId?: TaskIdentifier) => Set<TaskIdentifier>,
		private readonly outcomes: { markFailed: (taskId: TaskIdentifier) => void; markCanceled: (taskId: TaskIdentifier) => void }
	) {
		this.executor = this.createExecutor();
	}

	// Each worker re-loads nadle and the config, so never start more than the run can use.
	private createExecutor(): Executor {
		const { minWorkers, maxWorkers } = this.context.options;

		if (maxWorkers === 1) {
			return new InlineExecutor(this.context as unknown as Nadle);
		}

		const maxThreads = Math.max(1, Math.min(maxWorkers, this.context.taskScheduler.scheduledTask.length));

		return new PoolExecutor({ maxThreads, minThreads: Math.min(minWorkers, maxThreads) });
	}

	/**
	 * Lets every in-flight task settle before the pool is destroyed, so a task that
	 * was already running reports its own verdict instead of being terminated and
	 * recorded as canceled. Fail-fast is unaffected: `pushTask` throws before it
	 * queries the scheduler, so tasks that never started are never dispatched.
	 */
	public async run() {
		let settle: () => void;
		const stopListening = this.stopChildrenOnSignal();

		try {
			settle = await this.pushTasks(this.getNextReadyTasks());
		} finally {
			stopListening();
			await this.executor.destroy();
		}

		settle();

		const [firstFailure] = this.failures;

		if (firstFailure !== undefined) {
			throw firstFailure;
		}
	}

	/**
	 * On SIGINT or SIGTERM, stops every child the tasks started (bounded wait), then re-raises
	 * the signal so the exit status stays the conventional one for that signal.
	 */
	private stopChildrenOnSignal(): () => void {
		const signals = ["SIGINT", "SIGTERM"] as const;
		const remove = () => signals.forEach((signal) => Process.removeListener(signal, onSignal));
		const onSignal = (signal: NodeJS.Signals) => {
			remove();
			void terminateChildren(signal, CHILD_STOP_GRACE_MS).finally(() => Process.kill(Process.pid, signal));
		};

		signals.forEach((signal) => Process.on(signal, onSignal));

		return remove;
	}

	/**
	 * Dispatches a set of ready tasks and waits for all of them to settle. Returns a
	 * thunk that rethrows the first failure, letting the caller decide when to surface
	 * it — `run` defers it until after the pool is destroyed.
	 */
	private async pushTasks(taskIds: Set<TaskIdentifier>): Promise<() => void> {
		const results = await Promise.allSettled(Array.from(taskIds).map((taskId) => this.pushTask(taskId)));
		const failure = results.find((result) => result.status === "rejected");

		return () => {
			if (failure) {
				throw failure.reason;
			}
		};
	}

	private async pushTask(taskId: string) {
		const task = this.context.taskRegistry.getTaskById(taskId);

		try {
			const { executeType, outputsFingerprint } = await this.executeWorker(taskId);

			if (outputsFingerprint) {
				this.outputFingerprints.set(taskId, outputsFingerprint);
			}

			if (executeType === "execute") {
				await this.context.eventEmitter.onTaskFinish(task);
			} else if (executeType === "up-to-date") {
				await this.context.eventEmitter.onTaskUpToDate(task);
			} else if (executeType === "from-cache") {
				await this.context.eventEmitter.onTaskRestoreFromCache(task);
			} else if (executeType === "skipped") {
				await this.context.eventEmitter.onTaskSkipped(task);
			} else {
				throw new Error(`Unknown execute type: ${executeType}`);
			}
		} catch (error) {
			if (!(await this.handleTaskError(taskId, error))) {
				return;
			}
		}

		// Under --continue a failed task still advances the scheduler: it settles, its
		// dependents lose an indegree (admission then rejects them), and a sequential
		// run moves on to the next main task instead of stalling on the failure.
		(await this.pushTasks(this.getNextReadyTasks(taskId)))();
	}

	/**
	 * Records a task's failure and decides whether the run goes on. Throws the failure
	 * under fail-fast; returns false when the task was canceled, so a terminated task
	 * never advances the scheduler on another task's behalf.
	 */
	private async handleTaskError(taskId: TaskIdentifier, error: unknown): Promise<boolean> {
		const task = this.context.taskRegistry.getTaskById(taskId);

		if (
			error instanceof Error &&
			error.message === TERMINATING_WORKER_ERROR &&
			this.context.executionTracker.getTaskStatus(task.id) === TaskStatus.Running
		) {
			await this.context.eventEmitter.onTaskCanceled(task);
			this.outcomes.markCanceled(taskId);

			return false;
		}

		const failure = toTaskExecutionError(error, task.label);

		await this.context.eventEmitter.onTaskFailed(task, failure);
		this.failures.push(failure);
		this.outcomes.markFailed(taskId);

		if (!this.context.options.continue) {
			throw failure;
		}

		return true;
	}

	private async executeWorker(taskId: string) {
		const task = this.context.taskRegistry.getTaskById(taskId);
		let executeType: "execute" | "up-to-date" | "from-cache" | "skipped" = "execute";

		const notify: Notifier = async (message: WorkerMessage) => {
			if (message.type === "start") {
				await this.context.eventEmitter.onTaskStart(task, message.threadId);
			} else if (message.type === "cache") {
				this.context.executionTracker.recordCacheVerdict(task.id, message.cache);
			} else if (message.type === "up-to-date") {
				executeType = "up-to-date";
			} else if (message.type === "from-cache") {
				executeType = "from-cache";
			} else if (message.type === "skipped") {
				executeType = "skipped";
			}
		};

		const workerParams: WorkerParams = {
			taskId: task.id,
			env: process.env,
			options: { ...this.context.options, footer: false },
			dependencyFingerprints: this.collectDependencyFingerprints(taskId),
			// Worker threads have no TTY of their own: they follow the main thread's verdict.
			color: shouldColor({
				env: process.env,
				isTTY: !!process.stdout.isTTY,
				json: this.context.options.json,
				reporter: this.context.options.reporter
			})
		};

		const outputsFingerprint = await this.executor.run(workerParams, notify);

		return { executeType, outputsFingerprint };
	}

	private collectDependencyFingerprints(taskId: TaskIdentifier): Record<string, string> {
		const deps = this.context.taskScheduler.getDirectDependencies(taskId);
		const fingerprints: Record<string, string> = {};

		for (const depId of deps) {
			const fp = this.outputFingerprints.get(depId);

			if (fp) {
				fingerprints[depId] = fp;
			}
		}

		return fingerprints;
	}
}
