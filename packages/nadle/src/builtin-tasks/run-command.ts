import { type MaybeArray } from "../core/index.js";
import { type RunnerContext } from "../core/interfaces/task.js";
import { TaskExecutionError } from "../core/utilities/nadle-error.js";
import { IS_WINDOWS, trackChild } from "../core/engine/child-processes.js";

/**
 * Normalizes a task's `args` option: a string is split into arguments on spaces
 * (backslash-escaped spaces are preserved); an array is taken as-is. One semantic
 * for all exec-based builtin tasks.
 */
export async function normalizeArgs(args: MaybeArray<string> | undefined): Promise<string[]> {
	if (typeof args !== "string") {
		return args == null ? [] : [...args];
	}

	// execa loads on first use so that merely importing the package stays cheap.
	const { parseCommandString } = await import("execa");

	return parseCommandString(args);
}

interface RunCommandParams {
	/** The binary to spawn. */
	readonly command: string;
	/** Info log line emitted after the command completes successfully. */
	readonly doneMessage: string;
	/** Configured arguments; the runner context's passthrough args are appended after them. */
	readonly args: readonly string[];
	/** Builds the info log line emitted before spawning, from the final argument list. */
	readonly startMessage: (finalArgs: readonly string[]) => string;
}

function colorEnv(): Record<string, string> {
	const hasColorPreference = process.env.FORCE_COLOR !== undefined || process.env.NO_COLOR !== undefined;

	return hasColorPreference ? {} : { FORCE_COLOR: "1" };
}

/**
 * Forwards output to `log` one line per call, without its newline: how a child splits its
 * writes into chunks is timing-dependent, so the partial last line waits for more output.
 */
function createLineBuffer(log: (line: string) => void) {
	let pending = "";

	return {
		flush(): void {
			if (pending !== "") {
				log(pending);
				pending = "";
			}
		},
		push(chunk: string): void {
			const lines = (pending + chunk).split(/\r?\n/);
			pending = lines.pop() ?? "";

			for (const line of lines) {
				log(line);
			}
		}
	};
}

/**
 * Shared runner for exec-based builtin tasks: appends passthrough args, spawns the
 * command in the task's working directory (forcing color unless FORCE_COLOR or NO_COLOR is
 * set), puts the `node_modules/.bin` of the working directory and each ancestor on PATH, streams combined output to the task logger line by line, and wraps failures in a
 * TaskExecutionError.
 */
export async function runCommand(context: RunnerContext, { args, command, doneMessage, startMessage }: RunCommandParams): Promise<void> {
	const { execa } = await import("execa");
	const finalArgs = [...args, ...context.passthroughArgs];

	context.logger.info(startMessage(finalArgs));

	const subprocess = execa(command, finalArgs, {
		all: true,
		env: colorEnv(),
		// Same lookup a package manager does, so tasks behave the same however nadle was started.
		preferLocal: true,
		// Own process group, so a signal to nadle can reach the whole tree; Windows would open a console.
		detached: !IS_WINDOWS,
		cwd: context.workingDir
	});
	const untrack = trackChild(subprocess.pid);
	const output = createLineBuffer((text) => context.logger.log(text));

	subprocess.all?.on("data", (chunk) => {
		output.push(chunk.toString());
	});

	try {
		await subprocess;
	} catch (error) {
		untrack();
		output.flush();

		const exitCode = (error as { exitCode?: number }).exitCode;

		throw new TaskExecutionError(`Command failed${exitCode !== undefined ? ` with exit code ${exitCode}` : ""}: ${command} ${finalArgs.join(" ")}`, {
			cause: error
		});
	}

	untrack();
	output.flush();
	context.logger.info(doneMessage);
}
