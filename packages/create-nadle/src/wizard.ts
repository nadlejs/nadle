import * as p from "@clack/prompts";

import type { ScriptEntry, WizardAnswers, MigrationMode, ProjectContext } from "./types.js";

function formatScriptLabel(script: ScriptEntry): string {
	const tag = script.category === "long-running" || script.category === "release" ? ` [${script.category}]` : "";

	return `${script.name} (${script.command})${tag}`;
}

function buildScriptOptions(context: ProjectContext): Array<{
	value: string;
	label: string;
	hint?: string;
	initialValue?: boolean;
}> {
	const nonLifecycle = context.scripts.filter((s) => s.category !== "lifecycle");

	return nonLifecycle.map((script) => ({
		value: script.name,
		label: formatScriptLabel(script),
		initialValue: script.category === "task" || script.category === "pre-post",
		hint: script.category === "long-running" || script.category === "release" ? "excluded by default" : undefined
	}));
}

async function confirmRoot(context: ProjectContext, cwd: string): Promise<boolean> {
	if (cwd === context.rootDir) {
		return true;
	}

	const result = await p.confirm({
		message: `Detected project root: ${context.rootDir}. Continue?`
	});

	if (p.isCancel(result)) {
		return false;
	}

	return result;
}

async function confirmOverwrite(): Promise<boolean> {
	const result = await p.confirm({
		message: "nadle.config.ts already exists. Overwrite?"
	});

	if (p.isCancel(result)) {
		return false;
	}

	return result;
}

async function selectMode(): Promise<MigrationMode | null> {
	const result = await p.select<MigrationMode>({
		message: "How should your scripts become nadle tasks?",
		options: [
			{
				value: "convert",
				label: "Convert",
				hint: "turn scripts into native tasks where possible"
			},
			{
				value: "wrap",
				label: "Wrap all",
				hint: "every script becomes a task that runs it, nothing converted"
			}
		]
	});

	return p.isCancel(result) ? null : result;
}

/** Ask whether to apply the package.json rewrite shown just before. Defaults to no. */
export async function confirmRewrite(): Promise<boolean> {
	const result = await p.confirm({
		initialValue: false,
		message: "Rewrite these package.json scripts to call nadle?"
	});

	return !p.isCancel(result) && result;
}

async function selectScripts(context: ProjectContext): Promise<string[] | null> {
	const options = buildScriptOptions(context);

	if (options.length === 0) {
		return [];
	}

	const result = await p.multiselect({
		options,
		message: "Select scripts to migrate as nadle tasks"
	});

	if (p.isCancel(result)) {
		return null;
	}

	return result;
}

/** Ask whether to add the nadle section to AGENTS.md. Defaults to yes. */
async function confirmAgents(): Promise<boolean | null> {
	const result = await p.confirm({
		initialValue: true,
		message: "Add a nadle section to AGENTS.md for coding agents?"
	});

	return p.isCancel(result) ? null : result;
}

/** Run the interactive setup wizard. Returns null if user cancels. */
export async function runWizard(context: ProjectContext, cwd: string, wrap: boolean, askAgents: boolean): Promise<WizardAnswers | null> {
	p.intro("create-nadle");

	const rootConfirmed = await confirmRoot(context, cwd);

	if (!rootConfirmed) {
		p.cancel("Setup cancelled.");

		return null;
	}

	if (context.hasConfig) {
		const overwrite = await confirmOverwrite();

		if (!overwrite) {
			p.cancel("Keeping existing config.");

			return null;
		}
	}

	const mode = wrap ? "wrap" : await selectMode();

	if (mode === null) {
		p.cancel("Setup cancelled.");

		return null;
	}

	const selected = mode === "wrap" ? [] : await selectScripts(context);

	if (selected === null) {
		p.cancel("Setup cancelled.");

		return null;
	}

	const addAgents = askAgents ? await confirmAgents() : false;

	if (addAgents === null) {
		p.cancel("Setup cancelled.");

		return null;
	}

	return {
		mode,
		addAgents,
		confirmRoot: true,
		selectedScripts: selected,
		overwriteConfig: context.hasConfig
	};
}
