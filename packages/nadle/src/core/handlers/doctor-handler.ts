import Path from "node:path";
import Util from "node:util";
import Fs from "node:fs/promises";

import c from "tinyrainbow";
import { getWorkspaceById, countDeclaredWorkspaces } from "@nadle/project-resolver";

import { BaseHandler } from "./base-handler.js";
import { stringify } from "../utilities/stringify.js";
import { NadleError } from "../utilities/nadle-error.js";
import { MaybeArray } from "../utilities/maybe-array.js";
import { sanitizeStyled } from "../utilities/sanitize.js";
import { Declaration } from "../models/cache/declaration.js";
import { type Finding, checkTaskGraph } from "./doctor-graph-checks.js";
import { checkInputs, findMissingInputs } from "./doctor-input-checks.js";
import { type TaskConfiguration } from "../interfaces/task-configuration.js";

type Status = Finding["status"];

export class DoctorHandler extends BaseHandler {
	public readonly name = "doctor";
	public readonly description = "Diagnoses project, configuration, and cache health without executing tasks.";

	public canHandle(): boolean {
		return this.context.options.doctor;
	}

	public async handle(): Promise<void> {
		const findings: Finding[] = [
			this.checkProject(),
			...(await this.checkDeclaredWorkspaces()),
			await this.checkCacheDir(),
			...checkTaskGraph(this.context),
			...this.checkPartialCacheability(),
			...(await this.checkStaleOutputs()),
			...(await this.checkDeclaredInputs())
		];

		const errors = findings.filter((finding) => finding.status === "error").length;
		const warnings = findings.filter((finding) => finding.status === "warning").length;

		if (this.context.options.json) {
			const checks = findings.map((finding) => ({ ...finding, message: Util.stripVTControlCharacters(finding.message) }));

			this.context.logger.log(stringify({ checks, summary: { errors, warnings, checks: findings.length } }));
		} else {
			for (const finding of findings) {
				this.context.logger.log(`${DoctorHandler.icon(finding.status)} ${sanitizeStyled(finding.message, { multiline: true })}`);
			}

			this.context.logger.log("");
			this.context.logger.log(`Doctor: ${findings.length} checks, ${warnings} warning(s), ${errors} error(s).`);
		}

		if (errors > 0) {
			throw new NadleError(`Doctor found ${errors} error(s).`, 1);
		}
	}

	private static icon(status: Status): string {
		switch (status) {
			case "ok":
				return c.green("✓");
			case "warning":
				return c.yellow("!");
			case "error":
				return c.red("✗");
		}
	}

	private checkProject(): Finding {
		const { project } = this.context.options;

		return {
			status: "ok",
			message: `Project resolved: ${project.packageManager} package manager, ${project.workspaces.length} workspace(s).`
		};
	}

	private async checkDeclaredWorkspaces(): Promise<Finding[]> {
		const { project } = this.context.options;
		const declared = await countDeclaredWorkspaces(project.rootWorkspace.absolutePath);

		if (declared === undefined || declared === project.workspaces.length) {
			return [];
		}

		return [
			{
				status: "warning",
				message: `package.json declares ${declared} workspace(s) but ${project.workspaces.length} were resolved; tasks of the missing workspaces do not exist. Check the workspace configuration of the ${project.packageManager} package manager.`
			}
		];
	}

	private async checkCacheDir(): Promise<Finding> {
		const { cacheDir } = this.context.options;

		try {
			await Fs.access(cacheDir);
		} catch {
			// A missing cache directory is normal (nothing cached yet).
			return { status: "ok", message: `Cache directory not yet created at ${cacheDir}.` };
		}

		try {
			await Fs.access(cacheDir, Fs.constants.W_OK);

			return { status: "ok", message: `Cache directory is writable at ${cacheDir}.` };
		} catch {
			return { status: "warning", message: `Cache directory is not writable at ${cacheDir}.` };
		}
	}

	private checkPartialCacheability(): Finding[] {
		const findings: Finding[] = [];

		for (const task of this.context.taskRegistry.tasks) {
			const config = task.configResolver();
			const hasInputs = config.inputs !== undefined;
			const hasOutputs = config.outputs !== undefined;

			if (hasInputs === hasOutputs || config.cacheVerdict) {
				continue;
			}

			findings.push({
				status: "warning",
				message: hasInputs
					? `Task ${task.label} declares inputs but no outputs, so it is never cached. Add outputs, or set cacheVerdict if it produces no files.`
					: `Task ${task.label} declares outputs but no inputs, so it is never cached.`
			});
		}

		return findings;
	}

	private async checkStaleOutputs(): Promise<Finding[]> {
		const findings: Finding[] = [];

		for (const task of this.context.taskRegistry.tasks) {
			const config = task.configResolver();

			if (config.inputs === undefined || config.outputs === undefined) {
				continue;
			}

			const workingDir = this.resolveWorkingDir(task.workspaceId, config);
			const resolved = await Promise.all(MaybeArray.toArray(config.outputs).map((declaration) => Declaration.resolve(declaration, workingDir)));

			if (resolved.flat().length === 0) {
				findings.push({
					status: "warning",
					message: `Task ${task.label} has no existing declared outputs on disk; its cache cannot be trusted until it runs.`
				});
			}
		}

		return findings;
	}

	private async checkDeclaredInputs(): Promise<Finding[]> {
		const findings: Finding[] = [];
		const missingByFile = new Map<string, { pattern: string; tasks: string[] }>();

		for (const task of this.context.taskRegistry.tasks) {
			const config = task.configResolver();
			const workingDir = this.resolveWorkingDir(task.workspaceId, config);
			const messages = await checkInputs(task.label, config);

			findings.push(...messages.map((message) => ({ message, status: "warning" as const })));

			for (const { pattern, resolved } of await findMissingInputs(config, workingDir)) {
				const entry = missingByFile.get(resolved) ?? { pattern, tasks: [] };

				entry.tasks.push(task.label);
				missingByFile.set(resolved, entry);
			}
		}

		for (const [resolved, { tasks, pattern }] of missingByFile) {
			findings.push({
				tasks,
				status: "warning",
				message: `Input file "${pattern}" does not exist (resolved to ${resolved}); it is fingerprinted as absent. Declared by: ${tasks.join(", ")}.`
			});
		}

		return findings;
	}

	private resolveWorkingDir(workspaceId: string, config: TaskConfiguration): string {
		const workspace = getWorkspaceById(this.context.options.project, workspaceId);

		return Path.resolve(workspace.absolutePath, config.workingDir ?? "");
	}
}
