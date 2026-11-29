import { BaseHandler } from "./base-handler.js";
import { TaskPool } from "../engine/task-pool.js";
import { Messages } from "../utilities/messages.js";
import { ResolvedTask } from "../interfaces/resolved-task.js";

export class ExecuteHandler extends BaseHandler {
	public readonly name = "execute";
	public readonly description = "Executes the specified tasks.";

	public canHandle(): boolean {
		return true;
	}

	public async handle() {
		let chosenTasks = this.context.options.tasks.map(ResolvedTask.getId);

		if (chosenTasks.length === 0) {
			// The interactive picker needs a TTY for raw-mode stdin. Without one
			// (CI, pipes, exec-based tests) Ink crashes, so fall back to a message.
			if (!process.stdin.isTTY) {
				return this.reportNothingToRun();
			}

			this.context.updateState((state) => ({ ...state, selectingTasks: true }));
			// Dynamic import keeps ink and react off every run that does not open the picker.
			const { renderTaskSelection } = await import("../views/tasks-selection.js");
			chosenTasks = await renderTaskSelection(
				this.context.taskRegistry.tasks.map(({ id, label, configResolver }) => {
					return { id, label, description: configResolver().description };
				})
			);
			this.context.updateState((state) => ({ ...state, selectingTasks: false }));

			if (chosenTasks.length === 0) {
				return this.reportNothingToRun();
			}
		}

		if (this.since !== undefined) {
			chosenTasks = await this.filterAffected(chosenTasks, this.since);

			if (chosenTasks.length === 0) {
				this.context.logger.log(Messages.NoTasksAffected(this.since));

				return;
			}
		}

		const { passthroughArgs } = this.context.options;

		if (passthroughArgs.length > 0 && chosenTasks.length > 1) {
			this.context.logger.log(Messages.PassthroughArgsNotice([...passthroughArgs], chosenTasks));
		}

		const scheduler = this.context.taskScheduler.init(chosenTasks);
		await this.context.eventEmitter.onTasksScheduled(scheduler.scheduledTask.map((taskId) => this.context.taskRegistry.getTaskById(taskId)));

		await new TaskPool(this.context, (taskId) => scheduler.getReadyTasks(taskId), {
			markFailed: (taskId) => scheduler.markFailed(taskId),
			markCanceled: (taskId) => scheduler.markCanceled(taskId)
		}).run();
	}

	// The run still exits 0, but it must not read as a success: say why nothing ran.
	private reportNothingToRun(): void {
		const excluded = this.context.options.excludedTasks.map(({ rawInput }) => rawInput);

		this.context.logger.log(excluded.length === 0 ? Messages.NoTasksFound() : Messages.NothingLeftAfterExclude(excluded));
		this.context.updateState((state) => ({ ...state, nothingToRun: true }));
	}
}
