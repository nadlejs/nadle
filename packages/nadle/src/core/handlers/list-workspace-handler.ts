import c from "tinyrainbow";
import { type Workspace, getAllWorkspaces, isRootWorkspaceId } from "@nadle/project-resolver";

import { BaseHandler } from "./base-handler.js";
import { highlight } from "../utilities/utils.js";
import { stringify } from "../utilities/stringify.js";
import { sanitizeText } from "../utilities/sanitize.js";
import { createTree } from "../utilities/create-tree.js";
import { StringBuilder } from "../utilities/string-builder.js";

export class ListWorkspacesHandler extends BaseHandler {
	public readonly name = "listWorkspaces";
	public readonly description = "Lists all available workspaces.";

	public canHandle(): boolean {
		return this.context.options.listWorkspaces;
	}

	public handle() {
		const workspaces = getAllWorkspaces(this.context.options.project);

		const parentWorkspaceMap = this.computeParentWorkspaceMap(workspaces);

		if (this.context.options.json) {
			this.context.logger.log(
				stringify(
					workspaces.map((workspace) => ({
						id: workspace.id,
						label: workspace.label,
						parent: parentWorkspaceMap[workspace.id]?.id ?? null
					}))
				)
			);

			return;
		}

		const childrenWorkspaceMap = Object.fromEntries(
			workspaces.map(({ id }) => [id, workspaces.filter((workspace) => parentWorkspaceMap[workspace.id]?.id === id)])
		);

		this.context.logger.log(c.bold("Available workspaces:\n"));

		const tree = createTree<Workspace>(
			this.context.options.project.rootWorkspace,
			(workspace) => childrenWorkspaceMap[workspace.id],
			(workspace) =>
				new StringBuilder()
					.add(isRootWorkspaceId(workspace.id) ? "Root workspace" : "Workspace")
					.add(highlight(workspace.id))
					.addIf(workspace.label !== workspace.id && workspace.label !== "", c.dim(`(alias: ${sanitizeText(workspace.label)})`))
					.build()
		);

		this.context.logger.log(tree.join("\n"));
	}

	private computeParentWorkspaceMap(workspaces: Workspace[]): Record<string, Workspace | null> {
		const parentWorkspaceMap: Record<string, Workspace | null> = {};

		for (const childWorkspace of workspaces) {
			if (isRootWorkspaceId(childWorkspace.id)) {
				parentWorkspaceMap[childWorkspace.id] = null;
				continue;
			}

			let currentParent: Workspace | null = null;

			for (const parent of workspaces) {
				if (parent.id === childWorkspace.id || !this.isParentWorkspace(parent, childWorkspace)) {
					continue;
				}

				if (!currentParent || parent.relativePath.length > currentParent.relativePath.length) {
					currentParent = parent;
				}
			}

			parentWorkspaceMap[childWorkspace.id] = currentParent;
		}

		return parentWorkspaceMap;
	}

	private isParentWorkspace(parentWorkspace: Workspace, childWorkspace: Workspace): boolean {
		if (isRootWorkspaceId(parentWorkspace.id)) {
			return true;
		}

		if (parentWorkspace.id === childWorkspace.id) {
			return false;
		}

		return childWorkspace.relativePath.startsWith(`${parentWorkspace.relativePath}/`);
	}
}
