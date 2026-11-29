import Path from "node:path";
import Fs from "node:fs/promises";

import { execa } from "execa";
import { it, expect, describe } from "vite-plus/test";
import { cliPath, withFixture, CONFIG_FILE, PACKAGE_JSON, createPackageJson, createPnpmWorkspace } from "setup";

async function scaffold(files: Parameters<typeof withFixture>[0]["files"]) {
	let result = { config: "", stdout: "" };

	await withFixture({
		files,
		fixtureDir: "real-projects",
		testFn: async ({ cwd }) => {
			const { stdout } = await execa("node", [cliPath, "--yes", "--no-agents"], { cwd });

			result = {
				stdout,
				config: await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8")
			};
		}
	});

	return result;
}

// Entries keep the order of a real package.json, which the object-key lint rule would reorder.
const SINGLE_PACKAGE_SCRIPTS = Object.fromEntries([
	["clean", "rimraf dist"],
	["build", "tsc -p ."],
	["lint", "eslint ."],
	["test", "vitest run"],
	["test:watch", "vitest"],
	["dev", "tsc -w"],
	["ci", "run-s clean lint build"],
	["verify", "npm-run-all -s lint build"],
	["check", "npm run lint && npm run build"],
	["build:all", "run-p lint test"],
	["lint:fix", "run-s lint:*"],
	["verify:keep", "run-s --continue-on-error lint build"],
	["prerelease", "npm run build"],
	["release", "npm run build && npm publish"],
	["deploy:docs", "firebase deploy"],
	["postbuild", "echo done"]
]);

describe("single package on npm scripts", () => {
	it("turns run-s, run-p, npm-run-all and && chains into dependsOn", async () => {
		const { config } = await scaffold({
			"package-lock.json": "{}",
			[PACKAGE_JSON]: createPackageJson("single", {
				devDependencies: { nadle: "*" },
				scripts: SINGLE_PACKAGE_SCRIPTS
			})
		});

		expect(config).toContain('tasks.register("ci", { dependsOn: ["clean", "lint", "build"] });');
		expect(config).toContain('tasks.register("verify", { dependsOn: ["lint", "build"] });');
		expect(config).toContain('tasks.register("check", { dependsOn: ["lint", "build"] });');
		expect(config).toContain('tasks.register("build-all", { dependsOn: ["lint", "test"] });');
		expect(config).not.toContain("run-s");
		expect(config).not.toContain("npm-run-all");
	});

	it("keeps a wrapper for a run-all pattern", async () => {
		const { config, stdout } = await scaffold({
			"package-lock.json": "{}",
			[PACKAGE_JSON]: createPackageJson("single", {
				devDependencies: { nadle: "*" },
				scripts: SINGLE_PACKAGE_SCRIPTS
			})
		});

		expect(config).toContain('options: { args: ["run", "lint:fix"] }');
		expect(stdout).toMatch(/lint:fix\s+->\s+lint-fix\s+wrapped.*glob/);
		expect(config).toContain('options: { args: ["run", "verify:keep"] }');
		expect(stdout).toMatch(/verify:keep\s+->\s+verify-keep\s+wrapped.*run-all/);
	});

	it("never converts watchers, dev servers, publish, release or deploy scripts", async () => {
		const { config, stdout } = await scaffold({
			"package-lock.json": "{}",
			[PACKAGE_JSON]: createPackageJson("single", {
				devDependencies: { nadle: "*" },
				scripts: SINGLE_PACKAGE_SCRIPTS
			})
		});

		for (const name of ["test-watch", "dev", "release", "deploy-docs"]) {
			expect(config).not.toContain(`"${name}"`);
		}

		expect(stdout).toMatch(/test:watch\s+skipped.*long-running/);
		expect(stdout).toMatch(/dev\s+skipped.*long-running/);
		expect(stdout).toMatch(/release\s+skipped.*publish, release or deploy/);
		expect(stdout).toMatch(/deploy:docs\s+skipped.*publish, release or deploy/);
	});

	it("ends with what still needs hand work", async () => {
		const { stdout } = await scaffold({
			"package-lock.json": "{}",
			[PACKAGE_JSON]: createPackageJson("single", {
				devDependencies: { nadle: "*" },
				scripts: SINGLE_PACKAGE_SCRIPTS
			})
		});

		const tail = stdout.slice(stdout.lastIndexOf("Still needs hand work:"));

		expect(stdout).toContain("Still needs hand work:");
		expect(stdout.indexOf("Project ready")).toBeLessThan(stdout.indexOf("Still needs hand work:"));
		expect(tail).toMatch(/not cached: clean, build, lint, test, lint-fix, verify-keep/);
		expect(tail).toMatch(/Wrapped.*lint:fix.*verify:keep/);
		expect(tail).toMatch(/Left in package.json:.*release.*deploy:docs.*postbuild/);
		expect(tail).not.toContain("turbo.json");
	});
});

describe("pnpm monorepo with turbo.json", () => {
	const files = {
		"pnpm-lock.yaml": "",
		"pnpm-workspace.yaml": createPnpmWorkspace(["packages/*"]),
		"turbo.json": '{ "tasks": { "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] } } }',
		packages: {
			a: {
				[PACKAGE_JSON]: createPackageJson("a", {
					scripts: { build: "tsc", test: "vitest run" }
				})
			}
		},
		[PACKAGE_JSON]: createPackageJson("root", {
			devDependencies: { nadle: "*" },
			scripts: Object.fromEntries([
				["build", "turbo run build"],
				["test", "turbo run test"],
				["release", "changeset publish"]
			])
		})
	};

	it("does not touch the plain root scripts and says turbo.json was not read", async () => {
		const { config, stdout } = await scaffold(files);

		expect(config).toContain('{ command: "turbo", args: ["run", "build"] }');
		expect(config).not.toContain("release");
		expect(stdout).toMatch(/release\s+skipped.*publish/);
		expect(stdout).toContain("turbo.json was not read");
	});
});
