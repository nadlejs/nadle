import { ListHandler } from "./list-handler.js";
import { GraphHandler } from "./graph-handler.js";
import { WatchHandler } from "./watch-handler.js";
import { DoctorHandler } from "./doctor-handler.js";
import { DryRunHandler } from "./dry-run-handler.js";
import { ExplainHandler } from "./explain-handler.js";
import { ExecuteHandler } from "./execute-handler.js";
import { CleanCacheHandler } from "./clean-cache-handler.js";
import { ShowConfigHandler } from "./show-config-handler.js";
import { CapabilitiesHandler } from "./capabilities-handler.js";
import { type HandlerConstructor } from "../interfaces/handler.js";
import { ListWorkspacesHandler } from "./list-workspace-handler.js";

/** Handlers that only inspect the project; their run prints no success summary. */
export const READ_ONLY_HANDLERS: ReadonlySet<string> = new Set(["list", "listWorkspaces", "graph", "explain", "dry-run", "doctor"]);

/** Handlers that honor or already emit JSON; `--json` is ignored by every other one. */
export const JSON_HANDLERS: ReadonlySet<string> = new Set([...READ_ONLY_HANDLERS, "show-config", "capabilities", "execute"]);

export const Handlers: HandlerConstructor[] = [
	ListHandler,
	ListWorkspacesHandler,
	CleanCacheHandler,
	GraphHandler,
	ExplainHandler,
	DryRunHandler,
	ShowConfigHandler,
	DoctorHandler,
	CapabilitiesHandler,
	WatchHandler,
	ExecuteHandler
];
