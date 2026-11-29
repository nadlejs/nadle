import Process from "node:process";

// Dependencies of the real CLI throw a raw SyntaxError below Node 20, so check first and
// load the CLI lazily. Keep this file free of static imports from the rest of the package.
const nodeVersion = Process.versions.node;

if (Number(nodeVersion.split(".")[0]) < 20) {
	Process.stderr.write(`nadle needs Node.js 22 or newer, found ${nodeVersion}.\n`);
	Process.exit(1);
}

await import("./run-cli.js");
