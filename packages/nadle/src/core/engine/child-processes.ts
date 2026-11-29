import Process from "node:process";
import ChildProcess from "node:child_process";

/** Reported by a worker thread so the main thread, the only one that sees signals, knows its children. */
export type ChildMessage = { readonly pid: number; readonly type: "child-spawned" | "child-exited" };

export const IS_WINDOWS = Process.platform === "win32";

interface ChildState {
	readonly live: Set<number>;
	exitHookInstalled: boolean;
	report?: (message: ChildMessage) => void;
}

// Shared through globalThis: the CLI and the config-loaded package are separate bundles, so a
// module-level variable would be two registries. Worker threads get their own globalThis.
const KEY = Symbol.for("nadle.childProcesses");
const holder = globalThis as unknown as Record<symbol, ChildState | undefined>;
const state: ChildState = (holder[KEY] ??= { live: new Set(), exitHookInstalled: false });

export function isChildMessage(message: { readonly type: string }): message is ChildMessage {
	return message.type === "child-spawned" || message.type === "child-exited";
}

/** Called once per worker thread: children are reported across the port instead of recorded here. */
export function reportChildrenTo(report: (message: ChildMessage) => void): void {
	state.report = report;
}

/** Records a child pid in the main thread; the exit hook is the last resort for stragglers. */
export function recordChild({ pid, type }: ChildMessage): void {
	if (type === "child-exited") {
		state.live.delete(pid);

		return;
	}

	state.live.add(pid);

	if (!state.exitHookInstalled) {
		state.exitHookInstalled = true;
		Process.on("exit", () => signalChildren("SIGKILL"));
	}
}

/** Tracks a spawned child until it exits. Returns the function that stops tracking it. */
export function trackChild(pid: number | undefined): () => void {
	if (pid === undefined) {
		return () => {};
	}

	const send = state.report ?? recordChild;

	send({ pid, type: "child-spawned" });

	return () => send({ pid, type: "child-exited" });
}

/**
 * Signals the child's whole process group where the platform has one (children are spawned
 * as group leaders); on Windows, which has no signals, the process tree is force-ended.
 */
function signalTree(pid: number, signal: NodeJS.Signals): void {
	if (IS_WINDOWS) {
		ChildProcess.spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" });

		return;
	}

	try {
		Process.kill(-pid, signal);
	} catch {
		// Not a group leader, or already gone: fall back to the process itself.
		try {
			Process.kill(pid, signal);
		} catch {
			// Already gone.
		}
	}
}

function signalChildren(signal: NodeJS.Signals): void {
	for (const pid of state.live) {
		signalTree(pid, signal);
	}
}

function isTreeAlive(pid: number): boolean {
	try {
		Process.kill(IS_WINDOWS ? pid : -pid, 0);

		return true;
	} catch {
		return false;
	}
}

/** Forwards `signal` to every tracked child tree, waits up to `graceMs`, then force-ends the rest. */
export async function terminateChildren(signal: NodeJS.Signals, graceMs: number): Promise<void> {
	const leaders = [...state.live];

	signalChildren(signal);

	const deadline = Date.now() + graceMs;

	while (Date.now() < deadline && leaders.some(isTreeAlive)) {
		await new Promise((resolve) => setTimeout(resolve, 25));
	}

	for (const pid of leaders.filter(isTreeAlive)) {
		signalTree(pid, "SIGKILL");
	}
}
