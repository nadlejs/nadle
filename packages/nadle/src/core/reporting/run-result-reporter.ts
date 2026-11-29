import Perf from "node:perf_hooks";

import { type ExecutionContext } from "../context.js";
import { stringify } from "../utilities/stringify.js";
import { NadleError } from "../utilities/nadle-error.js";
import { type Listener } from "../interfaces/listener.js";
import { TaskStatus } from "../interfaces/registered-task.js";
import { type RegisteredTask } from "../interfaces/registered-task.js";
import { classifyNonExecutedTasks } from "../engine/failure-classifier.js";
import { profileAccessors, collectProfileData } from "./profile-report.js";

const STATUS_NAMES: Partial<Record<TaskStatus, string>> = {
	[TaskStatus.Failed]: "failed",
	[TaskStatus.Skipped]: "skipped",
	[TaskStatus.Running]: "canceled",
	[TaskStatus.Canceled]: "canceled",
	[TaskStatus.Finished]: "executed",
	[TaskStatus.UpToDate]: "up-to-date",
	[TaskStatus.FromCache]: "from-cache"
};

/**
 * Writes the machine-readable run result (spec/13-reporting.md) to stdout when `--json`
 * is set on an execution. Holds its own start time: the tracker's duration ticks every 100 ms.
 */
export class RunResultReporter implements Listener {
	private startTime = 0;
	private readonly errors = new Map<string, string>();

	public constructor(private readonly context: ExecutionContext) {}

	public onExecutionStart() {
		this.startTime = Perf.performance.now();
	}

	public async onTaskFailed(task: RegisteredTask, error: Error) {
		this.errors.set(task.id, error.message);
	}

	public onExecutionFinish() {
		this.emit(0, this.context.options.summary ? this.summary() : undefined);
	}

	public onExecutionFailed(error: unknown) {
		this.emit(error instanceof NadleError ? error.errorCode : 1);
	}

	private emit(exitCode: number, summary?: object) {
		if (!this.context.state.structuredRun) {
			return;
		}

		const tasks = this.tasks();
		const count = (status: string) => tasks.filter((task) => task.status === status).length;
		const totals = {
			scheduled: tasks.length,
			failed: count("failed"),
			blocked: count("blocked"),
			skipped: count("skipped"),
			canceled: count("canceled"),
			executed: count("executed"),
			upToDate: count("up-to-date"),
			fromCache: count("from-cache"),
			notStarted: count("not-started")
		};
		const document = {
			tasks,
			totals,
			summary,
			exitCode,
			version: 1,
			success: exitCode === 0,
			durationMs: Math.round(Perf.performance.now() - this.startTime)
		};

		this.context.logger.outputStream.write(`${stringify(document)}\n`);
	}

	private tasks() {
		const { taskRegistry, taskScheduler, executionTracker: tracker } = this.context;
		const { blocked } = classifyNonExecutedTasks({
			failedTaskIds: tracker.failedTaskIds,
			nonExecutedTaskIds: tracker.nonExecutedTaskIds,
			getTransitiveDependencies: (taskId) => taskScheduler.getTransitiveDependencies(taskId)
		});

		return taskScheduler.scheduledTask.map((id) => {
			const { status, duration } = tracker.getTaskState(id);
			const named = STATUS_NAMES[status] ?? (blocked.includes(id) ? "blocked" : "not-started");
			const message = this.errors.get(id);

			return {
				id,
				status: named,
				label: taskRegistry.getTaskById(id).label,
				cache: tracker.getCacheVerdict(id) ?? null,
				durationMs: duration === null ? null : Math.round(duration),
				...(message === undefined ? {} : { error: { message } })
			};
		});
	}

	private summary() {
		const { hotspots, criticalPath } = collectProfileData(profileAccessors(this.context, this.context.executionTracker));

		return {
			criticalPath: criticalPath && {
				path: criticalPath.path,
				durationMs: Math.round(criticalPath.duration)
			},
			hotspots: hotspots.map(({ label, duration, suggestion }) => ({
				label,
				suggestion,
				durationMs: Math.round(duration)
			}))
		};
	}
}
