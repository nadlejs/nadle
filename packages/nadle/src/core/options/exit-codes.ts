/** Process exit codes, listed in help, capabilities and the CLI reference. */
export const EXIT_CODES = [
	{ code: 0, meaning: "Every requested task succeeded." },
	{ code: 1, meaning: "A task failed, an unknown option or invalid option value, or an unexpected error." },
	{ code: 2, meaning: "Invalid configuration: config file missing or cannot be loaded, invalid task names or options." },
	{ code: 3, meaning: "A requested task or workspace was not found." },
	{ code: 4, meaning: "The task graph contains a dependency cycle." }
] as const;
