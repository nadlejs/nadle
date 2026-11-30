import Path from "node:path";
import Process from "node:process";

import yargs from "yargs";
import { hideBin } from "yargs/helpers";

import { runGuideIfRequested } from "./run-guide.js";
import { CLIOptions } from "./core/options/cli-options.js";
import { Nadle, type TaskCompletion } from "./core/nadle.js";
import { HELP_USAGE, HELP_EPILOGUE, COMPLETION_HELP } from "./help-text.js";
import { escapeJsonText } from "./core/utilities/sanitize.js";
import { CLIOptionsResolver } from "./core/options/cli-options-resolver.js";
import { toUsageError, USAGE_EXIT_CODE, findUnknownFlags, wantsMachineOutput } from "./core/options/usage-error.js";

// Matches how yargs itself detects zsh (SHELL / ZSH_NAME env). In zsh the completion
// script feeds entries to `_describe`, which renders `value:description`. Other shells
// (such as bash) treat the whole entry literally, so they get bare names.
function isZshShell(): boolean {
	const shell = Process.env.SHELL ?? "";
	const zshName = Process.env.ZSH_NAME ?? "";

	return shell.includes("zsh") || zshName.includes("zsh");
}

function formatCompletion(completion: TaskCompletion, zsh: boolean): string {
	if (!zsh) {
		return completion.label;
	}

	// `_describe` splits on the first unescaped colon, so every name needs its backslashes, then
	// colons, escaped, described or not.
	const name = completion.label.replace(/\\/g, "\\\\").replace(/:/g, "\\:");

	return completion.description ? `${name}:${completion.description}` : name;
}

/** The enum-like flag the word being completed is a value for, e.g. `--log-level`. */
function findChoiceFlagBeingCompleted(): { optionalValue: boolean } | undefined {
	const words = Process.argv.slice(Process.argv.indexOf("--get-yargs-completions") + 1);
	const previous = words.at(-2);

	if (previous === undefined || !previous.startsWith("--")) {
		return undefined;
	}

	const entry = Object.values(CLIOptions).find(({ key }) => key === previous.slice(2));
	const choices = (entry?.options as { choices?: readonly string[] } | undefined)?.choices;

	return choices === undefined ? undefined : { optionalValue: choices.includes("") };
}

type DefaultCompletions = (onCompleted?: (error: unknown, completions?: string[]) => void) => unknown;

function completeFlags(defaultCompletions: DefaultCompletions): Promise<string[]> {
	return new Promise((resolve) => {
		defaultCompletions((_error, completions) => resolve((completions ?? []).filter(Boolean)));
	});
}

// yargs completion callback signature is fixed (4 positional params).
// eslint-disable-next-line max-params
async function completeTaskNames(
	current: string,
	completionArgv: Record<string, unknown>,
	defaultCompletions: DefaultCompletions,
	done: (completions: string[]) => void
) {
	// Flags and enum flag values come from yargs; only a positional gets task names.
	// Do NOT re-read `parser.argv` here — that re-enters this callback and recurses.
	const choiceFlag = findChoiceFlagBeingCompleted();

	if (current.startsWith("-") || (choiceFlag && !choiceFlag.optionalValue)) {
		done(await completeFlags(defaultCompletions));

		return;
	}

	try {
		const completions = await new Nadle(
			CLIOptionsResolver.resolve(completionArgv as Parameters<typeof CLIOptionsResolver.resolve>[0])
		).getTaskCompletions();
		const zsh = isZshShell();

		const tasks = completions.map((completion) => formatCompletion(completion, zsh));

		done(choiceFlag ? [...(await completeFlags(defaultCompletions)), ...tasks] : tasks);
	} catch {
		// Completion must never surface errors; fall back to no task suggestions.
		done([]);
	}
}

const rawArgs = hideBin(Process.argv);

// yargs prints the script for any `completion` invocation, even with --help.
if (rawArgs.includes("completion") && rawArgs.some((arg) => arg === "--help" || arg === "-h")) {
	Process.stdout.write(`${COMPLETION_HELP}\n`);
	Process.exit(0);
}

// yargs ignores strict mode for the `completion` command; reject unknown flags like the default does.
if (rawArgs.includes("completion") && !rawArgs.includes("--get-yargs-completions")) {
	const unknownFlags = findUnknownFlags(rawArgs);

	if (unknownFlags.length > 0) {
		Process.stderr.write(`${toUsageError(`Unknown arguments: ${unknownFlags.join(", ")}`, undefined, rawArgs).message}\n`);
		Process.exit(USAGE_EXIT_CODE);
	}
}

const parser = yargs(hideBin(Process.argv))
	.scriptName("nadle")
	.command("$0 [tasks...]", "Execute one or more named tasks")

	.options({
		[CLIOptions.why.key]: CLIOptions.why.options,
		[CLIOptions.list.key]: CLIOptions.list.options,
		[CLIOptions.json.key]: CLIOptions.json.options,
		[CLIOptions.cache.key]: CLIOptions.cache.options,
		[CLIOptions.graph.key]: CLIOptions.graph.options,
		[CLIOptions.watch.key]: CLIOptions.watch.options,
		[CLIOptions.since.key]: CLIOptions.since.options,
		[CLIOptions.guide.key]: CLIOptions.guide.options,
		[CLIOptions.dryRun.key]: CLIOptions.dryRun.options,
		[CLIOptions.footer.key]: CLIOptions.footer.options,
		[CLIOptions.doctor.key]: CLIOptions.doctor.options,
		[CLIOptions.output.key]: CLIOptions.output.options,
		[CLIOptions.explain.key]: CLIOptions.explain.options,
		[CLIOptions.exclude.key]: CLIOptions.exclude.options,
		[CLIOptions.noCache.key]: CLIOptions.noCache.options,
		[CLIOptions.summary.key]: CLIOptions.summary.options,
		[CLIOptions.reporter.key]: CLIOptions.reporter.options,
		[CLIOptions.parallel.key]: CLIOptions.parallel.options,
		[CLIOptions.continue.key]: CLIOptions.continue.options,
		[CLIOptions.cacheDir.key]: CLIOptions.cacheDir.options,
		[CLIOptions.logLevel.key]: CLIOptions.logLevel.options,
		[CLIOptions.configKey.key]: CLIOptions.configKey.options,
		[CLIOptions.configFile.key]: CLIOptions.configFile.options,
		[CLIOptions.minWorkers.key]: CLIOptions.minWorkers.options,
		[CLIOptions.maxWorkers.key]: CLIOptions.maxWorkers.options,
		[CLIOptions.cleanCache.key]: CLIOptions.cleanCache.options,
		[CLIOptions.showConfig.key]: CLIOptions.showConfig.options,
		[CLIOptions.stacktrace.key]: CLIOptions.stacktrace.options,
		[CLIOptions.strictNames.key]: CLIOptions.strictNames.options,
		[CLIOptions.guideSearch.key]: CLIOptions.guideSearch.options,
		[CLIOptions.capabilities.key]: CLIOptions.capabilities.options,
		[CLIOptions.listWorkspaces.key]: CLIOptions.listWorkspaces.options,
		[CLIOptions.sinceDependents.key]: CLIOptions.sinceDependents.options
	})
	.usage(HELP_USAGE)
	.version("version", "Show version number", Nadle.version)
	.alias("v", "version")
	.help("help", "Show this help")
	.alias("h", "help")
	.group(
		[
			CLIOptions.parallel.key,
			CLIOptions.continue.key,
			CLIOptions.exclude.key,
			CLIOptions.noCache.key,
			CLIOptions.cleanCache.key,
			CLIOptions.list.key,
			CLIOptions.listWorkspaces.key,
			CLIOptions.graph.key,
			CLIOptions.dryRun.key,
			CLIOptions.watch.key,
			CLIOptions.explain.key,
			CLIOptions.since.key,
			CLIOptions.sinceDependents.key,
			CLIOptions.showConfig.key,
			CLIOptions.configKey.key,
			CLIOptions.json.key,
			CLIOptions.doctor.key,
			CLIOptions.capabilities.key,
			CLIOptions.guide.key,
			CLIOptions.guideSearch.key,
			CLIOptions.stacktrace.key
		],
		"Execution options:"
	)

	.group(
		[
			CLIOptions.configFile.key,
			CLIOptions.cacheDir.key,
			CLIOptions.logLevel.key,
			CLIOptions.minWorkers.key,
			CLIOptions.maxWorkers.key,
			CLIOptions.footer.key,
			CLIOptions.output.key,
			CLIOptions.reporter.key,
			CLIOptions.summary.key,
			CLIOptions.why.key,
			CLIOptions.strictNames.key
		],
		"General options:"
	)
	.group(["help", "version"], "Miscellaneous options:")
	.completion("completion", "Print a shell completion script (bash/zsh/fish)", completeTaskNames)
	.example("nadle test -- -u", "Run the test task, passing -u through to its underlying command")
	.epilogue(HELP_EPILOGUE)
	.parserConfiguration({ "populate--": true })
	.wrap(100)
	.strict()
	.fail((message, cause) => {
		const usageError = toUsageError(message, cause, hideBin(Process.argv));

		Process.stderr.write(`${usageError.message}\n`);

		if (wantsMachineOutput(hideBin(Process.argv))) {
			Process.stderr.write(`${escapeJsonText(JSON.stringify(usageError.record))}\n`);
		}

		Process.exit(usageError.exitCode);
	});

const argv = parser.parseSync();

// The guide ships with the package and needs no project, config or network.
await runGuideIfRequested(argv, Path.resolve(import.meta.dirname, ".."));

// yargs handles the `completion` command and `--get-yargs-completions` internally
// (printing and exiting). Skip normal execution in that case.
const isCompletion = argv._[0] === "completion" || "get-yargs-completions" in argv;

if (!isCompletion) {
	new Nadle(CLIOptionsResolver.resolve(argv)).execute();
}
