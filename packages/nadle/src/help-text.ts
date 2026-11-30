import { EXIT_CODES } from "./core/options/exit-codes.js";

export const COMPLETION_HELP = [
	"nadle completion",
	"",
	"Example:",
	"  nadle completion >> ~/.zshrc",
	"",
	"Print a shell completion script (bash/zsh/fish) to standard output.",
	"",
	"Install it by appending the output to your shell profile, then reload the shell:",
	"",
	"  nadle completion >> ~/.zshrc   # or ~/.bashrc, or your fish config",
	"",
	"TAB then completes option flags, the values of enum flags, and task names."
].join("\n");

// Examples come first: yargs prints its own Examples block after the flags.
export const HELP_USAGE = [
	"nadle [tasks...]",
	"",
	"Execute one or more named tasks",
	"",
	"Examples:",
	"$ nadle build                        Run build and the tasks it depends on",
	"$ nadle build test --dry-run --json  Print the plan as JSON without running it",
	"$ nadle --guide                      Print the agent guide and its topics, offline"
].join("\n");

export const HELP_EPILOGUE = [
	"Agents and scripts: --reporter agent, --json, --capabilities, --guide. Guide: https://nadle.dev/llms.txt",
	"JSON fields of each --json mode: nadle --guide json-output",
	"",
	"Exit codes:",
	...EXIT_CODES.map(({ code, meaning }) => `  ${code}  ${meaning}`)
].join("\n");
