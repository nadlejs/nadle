import { isCI } from "std-env";
import { disableDefaultColors, enabledDefaultColors } from "tinyrainbow";

interface ColorContext {
	readonly json: boolean;
	readonly isTTY: boolean;
	readonly reporter: string;
	readonly env: NodeJS.ProcessEnv;
}

/**
 * Color for a terminal, a CI log or an explicit FORCE_COLOR; never for the agent reporter
 * or JSON. The color library alone would color any piped run whenever TERM is set.
 */
export function shouldColor({ env, json, isTTY, reporter }: ColorContext): boolean {
	if (reporter === "agent" || json) {
		return false;
	}

	if (env.FORCE_COLOR !== undefined) {
		return env.FORCE_COLOR !== "0" && env.FORCE_COLOR !== "false";
	}

	return (isTTY || isCI) && env.NO_COLOR === undefined && env.TERM !== "dumb";
}

export function applyColor(enabled: boolean): void {
	if (enabled) {
		enabledDefaultColors();
	} else {
		disableDefaultColors();
	}
}
