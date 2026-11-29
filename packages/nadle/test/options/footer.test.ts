import { it, expect, describe } from "vite-plus/test";
import { exec, createExec, serializeANSI } from "setup";

describe.concurrent("--footer", () => {
	// Frames are never written to a non-TTY stream, so an explicit --footer shows no summary here.
	// Rendering itself needs a pseudo-terminal, which these spawned-CLI tests do not have.
	it("should not show summary on a non-TTY stdout even when enabled explicitly", async () => {
		const { stdout, exitCode } = await exec`copy --footer --max-workers 2`;

		expect(exitCode).toBe(0);
		expect(serializeANSI(stdout as string)).not.contain(`<Dim>Tasks      </BoldDim>`);
	});

	it("should not show summary when disabled explicitly", async () => {
		const { stdout, exitCode } = await exec`copy --no-footer`;

		expect(exitCode).toBe(0);
		expect(serializeANSI(stdout as string)).not.contain(`<Dim>Tasks      </BoldDim>`);
	});

	it("should not show summary in CI by default", async () => {
		const { stdout, exitCode } = await createExec({ env: { CI: "true" }, autoDisabledSummary: false })`copy`;

		expect(exitCode).toBe(0);
		expect(serializeANSI(stdout as string)).not.contain(`<Dim>Tasks      </BoldDim>`);
	});

	// The default is `!isCI && isTTY`; execa pipes stdout, so the non-TTY default is off.
	it("should not show summary on a non-TTY stdout by default", async () => {
		const { stdout, exitCode } = await createExec({ env: { CI: "false" }, autoDisabledSummary: false })`copy`;

		expect(exitCode).toBe(0);
		expect(serializeANSI(stdout as string)).not.contain(`<Dim>Tasks      </BoldDim>`);
	});
});
