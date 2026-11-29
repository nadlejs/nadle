import Path from "node:path";
import Fs from "node:fs/promises";

import { execa } from "execa";
import { it, expect, describe } from "vite-plus/test";
import { cliPath, withFixture, CONFIG_FILE, PACKAGE_JSON, createPackageJson } from "setup";

describe("script migration", () => {
	it("migrates simple scripts as ExecTask", async () => {
		await withFixture({
			fixtureDir: "migration",
			files: {
				"package-lock.json": "{}",
				[PACKAGE_JSON]: createPackageJson("simple", {
					devDependencies: { nadle: "*" },
					scripts: { build: "tsc", test: "vitest run" }
				})
			},
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes"], { cwd });

				const config = await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8");

				expect(config).toContain("ExecTask");
				expect(config).toContain('"build"');
				expect(config).toContain('command: "tsc"');
				expect(config).toContain('"test"');
				expect(config).toContain('command: "vitest"');
				expect(config).toContain("{ run: ExecTask, options: ");
				expect(config).not.toContain(".config(");
			}
		});
	});

	it("resolves pre/post dependencies", async () => {
		await withFixture({
			fixtureDir: "migration",
			files: {
				"package-lock.json": "{}",
				[PACKAGE_JSON]: createPackageJson("pre-post", {
					devDependencies: { nadle: "*" },
					scripts: {
						build: "tsc",
						prebuild: "rimraf dist"
					}
				})
			},
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes"], { cwd });

				const config = await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8");

				expect(config).toContain("DeleteTask");
				expect(config).toContain('"prebuild"');
				expect(config).toContain('dependsOn: ["prebuild"]');
			}
		});
	});

	it("excludes lifecycle scripts", async () => {
		await withFixture({
			fixtureDir: "migration",
			files: {
				"package-lock.json": "{}",
				[PACKAGE_JSON]: createPackageJson("lifecycle", {
					devDependencies: { nadle: "*" },
					scripts: {
						build: "tsc",
						prepare: "husky",
						postinstall: "patch-package"
					}
				})
			},
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes"], { cwd });

				const config = await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8");

				expect(config).toContain('"build"');
				expect(config).not.toContain('"prepare"');
				expect(config).not.toContain("husky");
				expect(config).not.toContain("patch-package");
			}
		});
	});

	it("excludes long-running scripts", async () => {
		await withFixture({
			fixtureDir: "migration",
			files: {
				"package-lock.json": "{}",
				[PACKAGE_JSON]: createPackageJson("long-running", {
					devDependencies: { nadle: "*" },
					scripts: {
						build: "tsc",
						dev: "next dev",
						start: "node server.js"
					}
				})
			},
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes"], { cwd });

				const config = await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8");

				expect(config).toContain('"build"');
				expect(config).not.toContain('"dev"');
				expect(config).not.toContain('"start"');
			}
		});
	});

	it("transforms task names correctly", async () => {
		await withFixture({
			fixtureDir: "migration",
			files: {
				"package-lock.json": "{}",
				[PACKAGE_JSON]: createPackageJson("name-transform", {
					devDependencies: { nadle: "*" },
					scripts: {
						"build:prod": "tsc",
						type_check: "tsc --noEmit"
					}
				})
			},
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes"], { cwd });

				const config = await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8");

				expect(config).toContain('"build-prod"');
				expect(config).toContain('"type-check"');
			}
		});
	});

	describe("shell operators", () => {
		const run = async (name: string, scripts: Record<string, string>) => {
			let result = { config: "", stdout: "" };

			await withFixture({
				fixtureDir: "migration",
				files: {
					"package-lock.json": "{}",
					[PACKAGE_JSON]: createPackageJson(name, {
						scripts,
						devDependencies: { nadle: "*" }
					})
				},
				testFn: async ({ cwd }) => {
					const { stdout } = await execa("node", [cliPath, "--yes"], { cwd });
					const config = await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8");

					result = { config, stdout };
				}
			});

			return result;
		};

		it("turns a chain of package scripts into dependsOn", async () => {
			const { config } = await run("chain", {
				build: "tsc",
				test: "vitest run",
				check: "npm run build && npm run test"
			});

			expect(config).toContain('tasks.register("check", { dependsOn: ["build", "test"] });');
			expect(config).not.toContain("&&");
		});

		it("keeps a trailing command as the task body after its script dependencies", async () => {
			const { config } = await run("tail", {
				build: "tsc",
				bundle: "npm run build && node release.js"
			});

			expect(config).toContain('{ script: "release.js" }');
			expect(config).toContain('dependsOn: ["build"]');
		});

		it("wraps scripts it cannot convert instead of passing operators as arguments", async () => {
			const { config, stdout } = await run("wrapped", {
				quoted: 'eslint "src/**"',
				find: "git ls-files | wc -l",
				fallback: "tsc || echo failed",
				lint: "eslint . && prettier --check ."
			});

			expect(config).not.toMatch(/"(&&|\|\||\||;)"/);
			expect(config).toContain('tasks.register("lint", { run: NpmTask, options: { args: ["run", "lint"] } });');
			expect(config).toContain('options: { args: ["run", "find"] }');
			expect(config).toContain('options: { args: ["run", "fallback"] }');
			expect(config).toContain('options: { args: ["run", "quoted"] }');
			expect(stdout).toContain("lint");
			expect(stdout).toContain("wrapped");
		});

		it("does not add a dependency on a script that is not migrated", async () => {
			const { config } = await run("missing-dep", {
				dev: "vite",
				build: "tsc",
				check: "npm run dev && npm run build"
			});

			expect(config).toContain('options: { args: ["run", "check"] }');
			expect(config).not.toContain('dependsOn: ["dev"');
		});
	});

	describe("summary", () => {
		it("lists every script with its fate and every rename", async () => {
			await withFixture({
				fixtureDir: "migration",
				files: {
					"package-lock.json": "{}",
					[PACKAGE_JSON]: createPackageJson("summary", {
						devDependencies: { nadle: "*" },
						scripts: {
							dev: "vite",
							build: "tsc",
							postbuild: "echo done",
							lint: "eslint . | cat",
							"build:docs": "typedoc",
							postinstall: "patch-package"
						}
					})
				},
				testFn: async ({ cwd }) => {
					const { stdout } = await execa("node", [cliPath, "--yes"], { cwd });

					expect(stdout).toMatch(/build:docs\s+->\s+build-docs/);
					expect(stdout).toMatch(/dev\s+skipped.*long-running/);
					expect(stdout).toMatch(/postinstall\s+skipped.*lifecycle/);
					expect(stdout).toMatch(/postbuild\s+skipped/);
					expect(stdout).toMatch(/lint\s+->\s+lint\s+wrapped.*pipe/);
					expect(stdout).toMatch(/Renamed/);
				}
			});
		});
	});

	it("generates dependsOn for a pre hook that only calls a script", async () => {
		await withFixture({
			fixtureDir: "migration",
			files: {
				"package-lock.json": "{}",
				[PACKAGE_JSON]: createPackageJson("pre-run", {
					devDependencies: { nadle: "*" },
					scripts: {
						build: "tsc",
						clean: "rimraf dist",
						prebuild: "npm run clean"
					}
				})
			},
			testFn: async ({ cwd }) => {
				await execa("node", [cliPath, "--yes"], { cwd });

				const config = await Fs.readFile(Path.join(cwd, CONFIG_FILE), "utf8");

				expect(config).toContain('tasks.register("prebuild", { dependsOn: ["clean"] });');
				expect(config).not.toContain('args: ["run", "clean"]');
			}
		});
	});
});
