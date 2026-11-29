#!/usr/bin/env node
/* eslint-disable no-console */
import Path from "node:path";
import Fs from "node:fs/promises";
import Process from "node:process";

import meow from "meow";
import { execa } from "execa";

import { detectProject } from "./detect.js";
import { generateConfig } from "./generate.js";
import type { MigrationPlan } from "./plan.js";
import { writeAgentsSection } from "./agents.js";
import { planScripts, planWrapAll } from "./plan.js";
import { runWizard, confirmRewrite } from "./wizard.js";
import { formatReport, formatHandWork } from "./report.js";
import { planRewrites, applyRewrites, formatRewriteDiff } from "./rewrite.js";
import type { ScriptEntry, PackageManager, ProjectContext } from "./types.js";

const cli = meow(
	`
  Usage
    $ create-nadle

  Options
    --yes, -y          Skip prompts and use defaults
    --wrap             Make every script a task that runs it; convert nothing
    --rewrite-scripts  Point converted scripts in package.json at nadle (shows the diff first)
    --no-agents        Do not add the nadle section to AGENTS.md

  Examples
    $ npm create nadle
    $ pnpm create nadle -- --yes
    $ npm create nadle -- --yes --wrap
`,
	{
		importMeta: import.meta,
		flags: {
			wrap: { default: false, type: "boolean" },
			agents: { default: true, type: "boolean" },
			rewriteScripts: { default: false, type: "boolean" },
			yes: { shortFlag: "y", default: false, type: "boolean" }
		}
	}
);

function isInteractive(): boolean {
	return !cli.flags.yes && Boolean(Process.stdin.isTTY);
}

function getRunner(pm: PackageManager): string {
	// A local install does not put nadle on PATH, so each manager needs its own runner.
	if (pm === "bun") {
		return "bunx nadle";
	}

	return pm === "npm" ? "npx nadle" : `${pm} nadle`;
}

function getStartCommand(pm: PackageManager): string {
	return `${getRunner(pm)} build`;
}

function printReady(pm: PackageManager): void {
	console.log(`\u2713 Project ready! Run \`${getStartCommand(pm)}\` to get started.`);
}

function getInstallArgs(pm: PackageManager): string[] {
	if (pm === "pnpm") {
		return ["install", "nadle", "-D"];
	}

	if (pm === "yarn") {
		return ["add", "nadle", "-D", "-W"];
	}

	if (pm === "bun") {
		return ["add", "-d", "nadle"];
	}

	return ["install", "nadle", "--save-dev"];
}

async function installNadle(context: ProjectContext): Promise<void> {
	const args = getInstallArgs(context.packageManager);

	console.log(`\u2713 Installing nadle...`);
	await execa(context.packageManager, args, {
		stdio: "inherit",
		cwd: context.rootDir
	});
}

async function writeConfig(rootDir: string, content: string): Promise<void> {
	const configPath = Path.join(rootDir, "nadle.config.ts");

	await Fs.writeFile(configPath, content, "utf8");
	console.log(`\u2713 Wrote nadle.config.ts`);
}

function printDetectionSummary(context: ProjectContext, wrap: boolean): void {
	console.log(`\u2713 Detected project root: ${context.rootDir}`);
	console.log(`\u2713 Detected package manager: ${context.packageManager}`);

	if (context.hasTypeScript) {
		console.log(`\u2713 Detected TypeScript project`);
	}

	if (context.isMonorepo) {
		console.log(`\u2713 Detected monorepo`);
	}

	if (wrap && context.scripts.length > 0) {
		console.log(`\u2713 Wrapping all ${context.scripts.length} scripts as tasks`);

		return;
	}

	const migratable = context.scripts.filter((s) => s.category === "task" || s.category === "pre-post");

	if (migratable.length > 0) {
		const names = migratable.map((s) => s.name).join(", ");
		console.log(`\u2713 Auto-migrating ${migratable.length} task-like scripts (${names})`);
	}
}

function reportHandWork(context: ProjectContext, plan: MigrationPlan): void {
	for (const line of formatHandWork(plan, context.hasTurbo)) {
		console.log(line);
	}
}

function reportPlan(plan: MigrationPlan): void {
	for (const line of formatReport(plan.fates)) {
		console.log(line);
	}
}

/** Show the diff, then apply it when the flag or the prompt says so. */
async function offerRewrite(context: ProjectContext, plan: MigrationPlan, ask: boolean): Promise<void> {
	if (!cli.flags.rewriteScripts && !ask) {
		return;
	}

	const rewritePlan = planRewrites(context.scripts, plan);
	const lines = formatRewriteDiff(rewritePlan);

	if (rewritePlan.rewrites.length === 0) {
		if (cli.flags.rewriteScripts) {
			console.log("\u2713 No package.json script to rewrite: only natively converted scripts qualify");
		}

		return;
	}

	for (const line of lines) {
		console.log(line);
	}

	if (!cli.flags.rewriteScripts && !(ask && (await confirmRewrite()))) {
		return;
	}

	await applyRewrites(context.rootDir, rewritePlan.rewrites);
	console.log(`\u2713 Rewrote ${rewritePlan.rewrites.length} package.json scripts`);
}

/** Add or refresh the marked section; reruns update it in place. */
async function offerAgents(context: ProjectContext, wanted: boolean): Promise<void> {
	if (!wanted) {
		return;
	}

	const outcome = await writeAgentsSection(context.rootDir, getRunner(context.packageManager));

	if (outcome === "skipped") {
		console.log("\u26a0 AGENTS.md has an unpaired nadle marker \u2014 left it untouched.");

		return;
	}

	const message = {
		created: "Created AGENTS.md",
		updated: "Updated AGENTS.md",
		unchanged: "AGENTS.md is up to date"
	};

	console.log(`\u2713 ${message[outcome]}`);
}

function planFor(context: ProjectContext, selected: ScriptEntry[], wrap: boolean): MigrationPlan {
	return wrap ? planWrapAll(context.scripts, context.packageManager) : planScripts(context.scripts, selected, context.packageManager);
}

async function runNonInteractive(cwd: string): Promise<void> {
	const context = await detectProject(cwd);

	printDetectionSummary(context, cli.flags.wrap);

	if (context.hasConfig) {
		console.log(`\u26a0 nadle.config.ts already exists \u2014 skipping config generation.`);
		await offerAgents(context, cli.flags.agents);

		return;
	}

	const taskScripts = context.scripts.filter((s) => s.category === "task" || s.category === "pre-post");
	const plan = planFor(context, taskScripts, cli.flags.wrap);

	reportPlan(plan);

	const config = generateConfig(context, plan.tasks);

	if (!context.hasNadle) {
		await installNadle(context);
	}

	await writeConfig(context.rootDir, config);
	await offerRewrite(context, plan, false);
	await offerAgents(context, cli.flags.agents);
	printReady(context.packageManager);
	reportHandWork(context, plan);
}

async function runInteractive(cwd: string): Promise<void> {
	const context = await detectProject(cwd);
	const answers = await runWizard(context, cwd, cli.flags.wrap, cli.flags.agents);

	if (answers === null) {
		return;
	}

	const selected = context.scripts.filter((s) => answers.selectedScripts.includes(s.name));
	const plan = planFor(context, selected, answers.mode === "wrap");

	reportPlan(plan);

	const config = generateConfig(context, plan.tasks);

	if (!context.hasNadle) {
		await installNadle(context);
	}

	await writeConfig(context.rootDir, config);
	await offerRewrite(context, plan, true);
	await offerAgents(context, answers.addAgents);
	printReady(context.packageManager);
	reportHandWork(context, plan);
}

async function main(): Promise<void> {
	const cwd = Process.cwd();

	if (isInteractive()) {
		await runInteractive(cwd);
	} else {
		await runNonInteractive(cwd);
	}
}

main().catch((err: unknown) => {
	const message = err instanceof Error ? err.message : String(err);
	console.error(`\u2717 Failed to create project: ${message}`);

	Process.exit(1);
});
