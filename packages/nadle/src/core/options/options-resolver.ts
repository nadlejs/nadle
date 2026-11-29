import Os from "node:os";
import Path from "node:path";

import { isCI } from "std-env";
import { type Project, configureProject, ROOT_WORKSPACE_ID } from "@nadle/project-resolver";

import { clamp } from "../utilities/utils.js";
import { ProjectResolver } from "./project-resolver.js";
import { TaskInputResolver } from "./task-input-resolver.js";
import { ResolvedTask } from "../interfaces/resolved-task.js";
import { ConfigurationError } from "../utilities/nadle-error.js";
import { DEFAULT_CACHE_DIR_NAME } from "../utilities/constants.js";
import { type TaskRegistry } from "../registration/task-registry.js";
import { applyColor, shouldColor } from "../utilities/color-policy.js";
import { type DefaultLogger } from "../interfaces/defaults/default-logger.js";
import { type FileOptionRegistry } from "../registration/file-option-registry.js";
import { DefaultFileReader } from "../interfaces/defaults/default-file-reader.js";
import { type NadleCLIOptions, type NadleFileOptions, type NadleResolvedOptions } from "./types.js";

export class OptionsResolver {
	private readonly defaultOptions = {
		why: false,
		json: false,
		cache: true,
		watch: false,
		doctor: false,
		output: "raw",
		summary: false,
		continue: false,
		parallel: false,
		logLevel: "log",
		cleanCache: false,
		showConfig: false,
		strictNames: false,
		maxCacheEntries: 5,
		capabilities: false,
		reporter: "default",
		sinceDependents: false,
		implicitDependencies: true,
		excludedTasks: [] as string[],
		passthroughArgs: [] as string[],
		footer: !isCI && !!process.stdout.isTTY,

		isWorkerThread: false
	} as const;

	public constructor(
		private readonly logger: DefaultLogger,
		private readonly taskRegistry: TaskRegistry,
		private readonly fileOptionRegistry: FileOptionRegistry
	) {}

	public async resolve(cliOptions: NadleCLIOptions): Promise<NadleResolvedOptions> {
		this.logger.configure(cliOptions);

		const { project, fileOptions } = await this.resolveProject(cliOptions.configFile);
		const baseOptions = { ...this.defaultOptions, ...fileOptions, ...cliOptions };

		this.logger.configure(baseOptions);
		this.taskRegistry.configure(project);

		applyColor(shouldColor({ env: process.env, json: !!baseOptions.json, isTTY: !!process.stdout.isTTY, reporter: baseOptions.reporter }));

		return {
			...baseOptions,
			project,

			// JSON must be the only thing on stdout, and repainted frames are noise in a capture.
			footer: baseOptions.json || !process.stdout.isTTY ? false : baseOptions.footer,

			cacheDir: Path.resolve(project.rootWorkspace.absolutePath, baseOptions.cacheDir ?? DEFAULT_CACHE_DIR_NAME),

			...this.resolveWorkers(baseOptions),
			...this.resolveTasks(project, baseOptions)
		};
	}

	private resolveWorkers(config: Partial<Record<"maxWorkers" | "minWorkers", string | number>>) {
		const maxWorkers = this.resolveWorker(config.maxWorkers);
		const minWorkers = Math.min(this.resolveWorker(config.minWorkers), maxWorkers);

		return { maxWorkers, minWorkers };
	}

	private resolveWorker(configValue: string | number | undefined) {
		let result: number;

		if (configValue === undefined) {
			result = this.availableWorkers - 1;
		} else if (typeof configValue === "number") {
			result = configValue;
		} else if (typeof configValue === "string") {
			result = Math.round((Number.parseInt(configValue) / 100) * this.availableWorkers);
		} else {
			throw new ConfigurationError(`Invalid worker value: ${configValue}`);
		}

		return clamp(result, 1, this.availableWorkers);
	}

	private get availableWorkers() {
		if (process.env.NADLE_MAX_WORKERS) {
			return Number(process.env.NADLE_MAX_WORKERS);
		}

		return Os.availableParallelism();
	}

	private resolveTasks(project: Project, options: { tasks?: string[]; strictNames?: boolean; excludedTasks?: string[] }) {
		const taskInputResolver = new TaskInputResolver(
			this.logger,
			this.taskRegistry.getTaskNameByWorkspace.bind(this.taskRegistry),
			options.strictNames
		);

		const excludedTasks = taskInputResolver.resolve(options.excludedTasks ?? [], project);
		const excludedTaskIds = new Set(excludedTasks.map(ResolvedTask.getId));
		const tasks = taskInputResolver.resolve(options.tasks ?? [], project).filter(({ taskId }) => !excludedTaskIds.has(taskId));

		return { tasks, excludedTasks };
	}

	private async resolveProject(configFileInput: string | undefined): Promise<{ project: Project; fileOptions: NadleFileOptions }> {
		const fileReader = new DefaultFileReader();

		const project = await new ProjectResolver().resolve(configFileInput, async (workspaceId: string, configFilePath: string) => {
			this.taskRegistry.onConfigureWorkspace(workspaceId);
			this.fileOptionRegistry.onConfigureWorkspace(workspaceId);

			await fileReader.read(configFilePath);
		});

		const { alias, ...fileOptions } = this.fileOptionRegistry.get(ROOT_WORKSPACE_ID);

		try {
			return { fileOptions, project: configureProject(project, alias) };
		} catch (error) {
			// configureProject validates aliases via the zero-dependency kernel, which throws
			// a plain Error. Translate it to a ConfigurationError so the message is surfaced
			// (the top-level handler only prints NadleError messages) with the config exit code.
			throw new ConfigurationError(error instanceof Error ? error.message : String(error));
		}
	}
}
