import Fs from "node:fs/promises";
import Process from "node:process";

// Dependencies of the real CLI throw a raw SyntaxError below Node 20, so check first and
// load the CLI lazily. Keep this file free of static imports from the rest of the package.
const nodeVersion = Process.versions.node;

if (Number(nodeVersion.split(".")[0]) < 20) {
	Process.stderr.write(`nadle needs Node.js 22 or newer, found ${nodeVersion}.\n`);
	Process.exit(1);
}

/** Lets `--version` skip loading the whole CLI; any other argument list takes the normal path. */
async function readRequestedVersion(args: readonly string[]): Promise<string | undefined> {
	if (args.length !== 1 || (args[0] !== "--version" && args[0] !== "-v")) {
		return undefined;
	}

	try {
		const manifest = JSON.parse(await Fs.readFile(new URL("../package.json", import.meta.url), "utf8"));

		return typeof manifest.version === "string" ? manifest.version : undefined;
	} catch {
		return undefined;
	}
}

const version = await readRequestedVersion(Process.argv.slice(2));

if (version === undefined) {
	await import("./run-cli.js");
} else {
	Process.stdout.write(`${version}\n`);
}
