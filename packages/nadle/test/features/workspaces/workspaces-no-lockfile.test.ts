import { it, expect, describe } from "vite-plus/test";
import { settle, config, fixture, getStdout, withGeneratedFixture } from "setup";

const packages = (name: string) => JSON.stringify({ name, private: true, version: "1.0.0" });

const files = fixture()
	.packageJson("no-lockfile", { workspaces: ["packages/*"] })
	.file("packages/app/package.json", packages("app"))
	.file("packages/lib/package.json", packages("lib"))
	.config(config().task("build"))
	.build();

describe.concurrent("workspaces declared without a lockfile", () => {
	it("lists the workspaces from the package.json workspaces field", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const stdout = await getStdout(exec`--list-workspaces`);

				expect(stdout).toContain("packages:app");
				expect(stdout).toContain("packages:lib");
			}
		}));

	it("accepts the object form of the workspaces field", () =>
		withGeneratedFixture({
			testFn: async ({ exec }) => {
				expect(await getStdout(exec`--list-workspaces`)).toContain("packages:app");
			},
			files: {
				...files,
				"package.json": JSON.stringify({ name: "x", private: true, type: "module", nadle: { root: true }, workspaces: { packages: ["packages/*"] } })
			}
		}));

	it("doctor reports the resolved workspaces without a warning", () =>
		withGeneratedFixture({
			files,
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("2 workspace(s)");
				expect(stdout).not.toContain("declares");
			}
		}));

	it("doctor warns when the declared workspaces are not resolved", () =>
		withGeneratedFixture({
			files: { ...files, "pnpm-workspace.yaml": "packages:\n  - nothing/*\n" },
			testFn: async ({ exec }) => {
				const { stdout, exitCode } = await settle(exec`--doctor`);

				expect(exitCode).toBe(0);
				expect(stdout).toContain("declares 2 workspace(s)");
				expect(stdout).toContain("but 0 were resolved");
			}
		}));
});
