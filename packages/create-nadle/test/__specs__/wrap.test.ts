import Path from "node:path";
import Fs from "node:fs/promises";

import { execa } from "execa";
import { it, expect, describe } from "vite-plus/test";
import { cliPath, withFixture, CONFIG_FILE, PACKAGE_JSON, createPackageJson } from "setup";

const SCRIPTS = {
	dev: "vite",
	build: "tsc",
	prebuild: "rimraf dist",
	"build:docs": "typedoc",
	postinstall: "patch-package",
	lint: "eslint . && prettier --check ."
};

async function scaffold(name: string, args: string[], scripts: Record<string, string> = SCRIPTS) {
	let result = { config: "", stdout: "", packageJson: "" };

	await withFixture({
		fixtureDir: "wrap",
		files: {
			"package-lock.json": "{}",
			[PACKAGE_JSON]: createPackageJson(name, { scripts, devDependencies: { nadle: "*" } })
		},
		testFn: async ({ cwd }) => {
			const { stdout } = await execa("node", [cliPath, "--yes", ...args], { cwd });

			result = {
				stdout,
				config: await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8"),
				packageJson: await Fs.readFile(Path.join(cwd, PACKAGE_JSON), "utf8")
			};
		}
	});

	return result;
}

describe("--wrap", () => {
	it("wraps every script, lifecycle and long-running ones included, and converts nothing", async () => {
		const { config, stdout } = await scaffold("wrap-all", ["--wrap"]);

		for (const name of ["build", "prebuild", "dev", "postinstall", "build-docs", "lint"]) {
			expect(config).toContain(`tasks.register("${name}", `);
		}

		expect(config).toContain('options: { args: ["run", "build:docs"] }');
		expect(config).not.toContain("ExecTask");
		expect(config).not.toContain("DeleteTask");
		expect(config).not.toContain("dependsOn");
		expect(stdout).not.toContain("converted (");
		expect(stdout).not.toContain("skipped (");
		expect(stdout).toContain("build:docs -> build-docs");
	});

	it("leaves package.json alone", async () => {
		const { packageJson } = await scaffold("wrap-untouched", ["--wrap"]);

		expect(JSON.parse(packageJson).scripts).toEqual(SCRIPTS);
	});

	it("never rewrites a wrapped script even when asked", async () => {
		const { stdout, packageJson } = await scaffold("wrap-no-rewrite", ["--wrap", "--rewrite-scripts"]);

		expect(JSON.parse(packageJson).scripts).toEqual(SCRIPTS);
		expect(stdout).toContain("No package.json script to rewrite");
	});
});

describe("--rewrite-scripts", () => {
	it("is off by default", async () => {
		const { stdout, packageJson } = await scaffold("rewrite-off", []);

		expect(JSON.parse(packageJson).scripts).toEqual(SCRIPTS);
		expect(stdout).not.toContain("package.json scripts:");
	});

	it("shows the diff and rewrites only natively converted scripts", async () => {
		const { stdout, packageJson } = await scaffold("rewrite-on", ["--rewrite-scripts"]);
		const scripts = JSON.parse(packageJson).scripts;

		expect(scripts["build:docs"]).toBe("nadle build-docs");
		expect(scripts.prebuild).toBe("nadle prebuild");
		expect(stdout).toContain('  - "build:docs": "typedoc"');
		expect(stdout).toContain('  + "build:docs": "nadle build-docs"');
		// The package manager runs "prebuild" before "build", so rewriting both would run it twice.
		expect(scripts.build).toBe("tsc");
		expect(stdout).toContain('"build" kept');
		// Wrapped, skipped and lifecycle scripts keep their commands: a wrapper would call itself.
		expect(scripts.lint).toBe(SCRIPTS.lint);
		expect(scripts.dev).toBe(SCRIPTS.dev);
		expect(scripts.postinstall).toBe(SCRIPTS.postinstall);
	});

	it("keeps the file's indentation and key order", async () => {
		let raw = "";

		await withFixture({
			fixtureDir: "wrap",
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes", "--rewrite-scripts"], { cwd });
				raw = await Fs.readFile(Path.join(cwd, PACKAGE_JSON), "utf8");
			},
			files: {
				"package-lock.json": "{}",
				[PACKAGE_JSON]: JSON.stringify({ name: "indent", devDependencies: { nadle: "*" }, scripts: { b: "tsc", a: "vitest run" } }, null, "  ")
			}
		});

		expect(raw).toContain('  "scripts": {\n    "b": "nadle b",\n    "a": "nadle a"\n  }');
		expect(raw.endsWith("\n")).toBe(true);
	});
});
