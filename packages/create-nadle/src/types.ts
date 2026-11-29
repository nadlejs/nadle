export type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

export type ScriptCategory = "task" | "long-running" | "release" | "lifecycle" | "pre-post";

export type NadleTaskType =
	| "ExecTask"
	| "PnpmTask"
	| "NpmTask"
	| "NpxTask"
	| "PnpxTask"
	| "NodeTask"
	| "DeleteTask"
	| "CopyTask"
	| "aggregate"
	| "inline";

export interface ScriptEntry {
	name: string;
	command: string;
	dependsOn: string[];
	parsedArgs: string[];
	nadleTaskName: string;
	parsedCommand: string;
	taskType: NadleTaskType;
	category: ScriptCategory;
	envVars: Record<string, string>;
}

type ScriptStatus = "converted" | "wrapped" | "skipped";

export interface ScriptFate {
	script: string;
	detail: string;
	taskName?: string;
	status: ScriptStatus;
}

export interface ProjectContext {
	rootDir: string;
	hasNadle: boolean;
	hasTurbo: boolean;
	hasConfig: boolean;
	isMonorepo: boolean;
	hasTypeScript: boolean;
	scripts: ScriptEntry[];
	packageManager: PackageManager;
	packageJson: Record<string, unknown>;
}

export type MigrationMode = "convert" | "wrap";

export interface WizardAnswers {
	addAgents: boolean;
	mode: MigrationMode;
	confirmRoot: boolean;
	overwriteConfig: boolean;
	selectedScripts: string[];
}
