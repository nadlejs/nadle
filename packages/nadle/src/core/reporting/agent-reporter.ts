import { formatTime } from "../utilities/utils.js";
import { type ExecutionContext } from "../context.js";
import { sanitizeText } from "../utilities/sanitize.js";
import { type Listener } from "../interfaces/listener.js";
import { StringBuilder } from "../utilities/string-builder.js";
import { countNonExecuted } from "../engine/failure-classifier.js";
import { profileAccessors, collectProfileData } from "./profile-report.js";
import { TaskStatus, type RegisteredTask } from "../interfaces/registered-task.js";
import { type TaskStats, type ExecutionTracker } from "../models/execution-tracker.js";

/**
 * Compact, plain-text reporter for AI agents and scripts. No colors, no
 * spinners, no footer, no banner — one stable line per task outcome and a
 * single machine-readable summary line at the end.
 */
export class AgentReporter implements Listener {
	private readonly tracker: ExecutionTracker;

	public constructor(private readonly context: ExecutionContext) {
		this.tracker = this.context.executionTracker;
	}

	private duration(task: RegisteredTask): string {
		return formatTime(this.tracker.getTaskState(task.id).duration ?? 0);
	}

	public async onTaskFinish(task: RegisteredTask) {
		this.context.logger.log(`DONE ${task.label} ${this.duration(task)}`);
	}

	public async onTaskUpToDate(task: RegisteredTask) {
		this.context.logger.log(`UP-TO-DATE ${task.label}`);
	}

	public async onTaskRestoreFromCache(task: RegisteredTask) {
		this.context.logger.log(`FROM-CACHE ${task.label}`);
	}

	public async onTaskSkipped(task: RegisteredTask) {
		this.context.logger.log(`SKIPPED ${task.label}`);
	}

	public async onTaskFailed(task: RegisteredTask) {
		this.context.logger.log(`FAILED ${task.label} ${this.duration(task)}`);
		this.context.logger.log(`REPRO nadle ${task.label}`);
	}

	public async onTaskCanceled(task: RegisteredTask) {
		this.context.logger.log(`CANCELED ${task.label}`);
	}

	public onExecutionFinish() {
		if (this.context.options.showConfig || this.ownsStdoutDocument()) {
			return;
		}

		if (this.context.options.summary) {
			this.emitProfile();
		}

		this.context.logger.log(this.summaryLine("SUCCESS"));
	}

	/** A read command under `--json` writes one document to stdout; a summary line would break parsing. */
	private ownsStdoutDocument(): boolean {
		return this.context.options.json === true && !this.context.state.structuredRun;
	}

	private emitProfile() {
		const { hotspots, criticalPath } = collectProfileData(profileAccessors(this.context, this.tracker));

		if (criticalPath !== null) {
			this.context.logger.log(`CRITICAL ${criticalPath.path.join(" ")} ${formatTime(criticalPath.duration)}`);
		}

		for (const hotspot of hotspots) {
			this.context.logger.log(`HOTSPOT ${hotspot.label} ${formatTime(hotspot.duration)} ${hotspot.suggestion}`);
		}
	}

	public onExecutionFailed(error: unknown) {
		if (!this.ownsStdoutDocument()) {
			this.context.logger.log(this.summaryLine("FAILED"));
		}

		if (this.context.options.stacktrace) {
			this.context.logger.error(sanitizeText(error instanceof Error ? (error.stack ?? error.message) : String(error), { multiline: true }));
		}
	}

	private summaryLine(result: "SUCCESS" | "FAILED"): string {
		const { blocked, notStarted } = countNonExecuted(this.context);

		const counts = new StringBuilder(" ")
			.add(`done ${this.stats[TaskStatus.Finished]}`)
			.add(this.stats[TaskStatus.UpToDate] > 0 && `up-to-date ${this.stats[TaskStatus.UpToDate]}`)
			.add(this.stats[TaskStatus.FromCache] > 0 && `cached ${this.stats[TaskStatus.FromCache]}`)
			.add(this.stats[TaskStatus.Skipped] > 0 && `skipped ${this.stats[TaskStatus.Skipped]}`)
			.add(this.stats[TaskStatus.Failed] > 0 && `failed ${this.stats[TaskStatus.Failed]}`)
			.add(this.stats[TaskStatus.Canceled] > 0 && `canceled ${this.stats[TaskStatus.Canceled]}`)
			.add(blocked > 0 && `blocked ${blocked}`)
			.add(notStarted > 0 && `not-started ${notStarted}`)
			.build();

		return `${result} in ${formatTime(this.tracker.duration)} (${counts})`;
	}

	private get stats(): TaskStats {
		return this.tracker.taskStats;
	}
}
