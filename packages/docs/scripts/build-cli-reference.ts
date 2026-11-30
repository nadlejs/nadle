import Url from "node:url";
import Path from "node:path";
import Fs from "node:fs/promises";

const outputFile = Path.join(import.meta.dirname, "..", "docs", "cli-reference.md");

// `CLIOptions` is not a public export of the `nadle` package, so we import the
// source file directly via tsx. The specifier is built at runtime so the docs
// tsconfig project does not pull `packages/nadle/src/**` across its boundary.
const cliOptionsPath = Path.join(import.meta.dirname, "..", "..", "nadle", "src", "core", "options", "cli-options.ts");

async function loadCliOptions(): Promise<Record<string, Entry>> {
	const moduleUrl = Url.pathToFileURL(cliOptionsPath).href;
	const loaded = (await import(moduleUrl)) as {
		CLIOptions: Record<string, Entry>;
	};

	return loaded.CLIOptions;
}

const FRONTMATTER = [
	"---",
	"description: Complete machine-readable reference of every Nadle CLI flag, its alias, type, default, and description, generated from source.",
	"keywords: [nadle, CLI, flags, options, reference, command line, task runner]",
	"---"
].join("\n");

const HEADER = `# CLI Reference

This page lists every Nadle command-line flag. It is generated from Nadle's source
(\`packages/nadle/src/core/options/cli-options.ts\`), so it always matches the installed version.

## Usage

\`\`\`bash
nadle [tasks...] [options]
\`\`\`

- \`tasks...\` — One or more task names to run, in order. Task names are positional arguments.
  A task may be a bare name (\`build\`) or workspace-qualified (\`docs:build\`).
- \`options\` — Any of the flags listed below.
- \`--\` — Everything after a bare \`--\` is passed through verbatim to the underlying task
  (for example \`nadle test -- --watch\` forwards \`--watch\` to the test runner).

For flags and exit codes in continuous integration, see [Using Nadle in CI](./guides/ci.md).

## Flags
`;

interface SharedContracts {
	EXIT_CODES: readonly { code: number; meaning: string }[];
	JSON_CONTRACTS: readonly {
		mode: string;
		shape: string;
		command: string;
		description: string;
		fields: readonly { name: string; type: string; optional?: boolean; description: string }[];
	}[];
}

// Exit codes and JSON fields are declared once in nadle's sources, like the flags.
async function loadContracts(): Promise<SharedContracts> {
	const dir = Path.join(import.meta.dirname, "..", "..", "nadle", "src", "core", "options");
	const exitCodes = (await import(Url.pathToFileURL(Path.join(dir, "exit-codes.ts")).href)) as Pick<SharedContracts, "EXIT_CODES">;
	const contracts = (await import(Url.pathToFileURL(Path.join(dir, "json-contracts.ts")).href)) as Pick<SharedContracts, "JSON_CONTRACTS">;

	return { ...exitCodes, ...contracts };
}

function renderJsonSection({ JSON_CONTRACTS }: SharedContracts): string {
	const modes = JSON_CONTRACTS.map(({ mode, shape, fields, command, description }) => {
		const rows = fields.map(({ name, type, optional, description: text }) => [
			`\`${name}\``,
			escapeCell(`${type}${optional ? ", optional" : ""}`),
			escapeCell(text)
		]);

		return `### \`${mode}\`\n\n\`${command}\` prints ${shape === "array" ? "an array of objects" : "one object"}. ${description}\n\n${renderTable(["Field", "Type", "Description"], rows)}`;
	});

	return `## JSON Output

Every \`--json\` document and its top-level fields. Fields are only added within a schema version;
\`nadle --capabilities\` carries the same list and a JSON Schema for each document under \`json\`,
and \`nadle --guide json-output\` prints it offline.

${modes.join("\n\n")}`;
}

const GUIDE_SECTION = `
## Offline Guide

\`nadle --guide\` prints the agent guide and the list of topics without a project or network access.
\`nadle --guide <topic>\` prints one topic, \`nadle --guide <topic>/<section>\` one section, and
\`nadle --guide-search <word>\` finds topics, sections and flags. Add \`--json\` for a parsable result.
`;

const FOOTER = `
## Shell Completion

The \`completion\` command prints a shell completion script (bash, zsh, or fish) to
standard output. Install it by appending the output to your shell profile:

\`\`\`bash
nadle completion >> ~/.zshrc   # or ~/.bashrc, or your fish config
\`\`\`

After reloading your shell, pressing TAB completes option flags (when the word starts
with \`-\`), the values of enum flags such as \`--log-level\`, and the live task names
defined by your configuration. In shells that can show a description next
to each candidate (such as zsh), task completions include the task's description,
matching what \`--list\` shows; tasks without a description complete to the bare name.
`;

interface RawOptions {
	type?: string;
	alias?: string;
	array?: boolean;
	hidden?: boolean;
	default?: unknown;
	describe?: string;
	description?: string;
	choices?: readonly string[];
	defaultDescription?: string;
}

interface Entry {
	key: string;
	options: RawOptions;
}

function escapeCell(value: string): string {
	return value.replace(/\|/g, "\\|");
}

function renderFlag(entry: Entry): string {
	const parts = [`\`--${entry.key}\``];

	if (entry.options.alias) {
		parts.push(`\`-${entry.options.alias}\``);
	}

	return parts.join(", ");
}

function renderType(options: RawOptions): string {
	if (options.choices && options.choices.length > 0) {
		const rendered = options.choices.map((choice) => (choice === "" ? "(empty)" : `\`${choice}\``)).join(" \\| ");

		return rendered;
	}

	const base = options.type ?? "string";

	return options.array ? `${base}[]` : base;
}

function renderDefault(options: RawOptions): string {
	if (options.defaultDescription !== undefined) {
		return `\`${options.defaultDescription}\``;
	}

	if (options.default !== undefined) {
		return `\`${JSON.stringify(options.default)}\``;
	}

	return "—";
}

function renderDescription(options: RawOptions): string {
	return options.description ?? options.describe ?? "";
}

/**
 * Renders a markdown table with padded columns, matching what prettier produces.
 * Emitting it unaligned leaves the tree dirty after every regeneration (#735).
 */
function renderTable(headers: string[], rows: string[][]): string {
	const widths = headers.map((header, index) => Math.max(header.length, ...rows.map((row) => row[index].length)));
	const line = (cells: string[]) => `| ${cells.map((cell, index) => cell.padEnd(widths[index])).join(" | ")} |`;

	return [line(headers), `| ${widths.map((width) => "-".repeat(width)).join(" | ")} |`, ...rows.map(line)].join("\n");
}

async function main() {
	const cliOptions = await loadCliOptions();
	const entries = Object.values(cliOptions).filter((entry) => !entry.options.hidden);

	const rows = entries.map((entry) => [
		renderFlag(entry),
		renderType(entry.options),
		renderDefault(entry.options),
		escapeCell(renderDescription(entry.options))
	]);

	const table = renderTable(["Flag", "Type", "Default", "Description"], rows);

	const contracts = await loadContracts();
	const exitCodes = renderTable(
		["Code", "Meaning"],
		contracts.EXIT_CODES.map(({ code, meaning }) => [`\`${code}\``, meaning])
	);
	const EXIT_CODES_SECTION = `## Exit Codes\n\n${exitCodes}`;

	const content = `${FRONTMATTER}\n\n${HEADER}\n${table}\n\n${EXIT_CODES_SECTION}\n\n${renderJsonSection(contracts)}\n${GUIDE_SECTION}${FOOTER}`;

	await Fs.writeFile(outputFile, content, "utf-8");

	console.log(`CLI reference generated at ${outputFile} (${entries.length} flags).`);
}

main().catch((error) => {
	console.error("Error building CLI reference.", error);
	// eslint-disable-next-line n/no-process-exit
	process.exit(1);
});
