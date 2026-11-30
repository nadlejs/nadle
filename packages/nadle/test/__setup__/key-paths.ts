interface Walk {
	readonly maxDepth: number;
	readonly paths: Set<string>;
}

/**
 * Reduce a JSON value to its sorted, unique key paths, with no values. Arrays add `[]` to the
 * path of their element keys, so an added key is one added line in a snapshot.
 */
export function keyPaths(value: unknown, maxDepth = Number.POSITIVE_INFINITY): string {
	const walk: Walk = { maxDepth, paths: new Set() };

	collect(value, { depth: 0, path: "" }, walk);

	return [...walk.paths].sort().join("\n") + "\n";
}

function collect(value: unknown, at: { path: string; depth: number }, walk: Walk): void {
	if (Array.isArray(value)) {
		if (at.path !== "") {
			walk.paths.add(`${at.path}[]`);
		}

		for (const item of value) {
			collect(item, { ...at, path: `${at.path}[]` }, walk);
		}

		return;
	}

	if (typeof value !== "object" || value === null || at.depth >= walk.maxDepth) {
		return;
	}

	for (const [key, child] of Object.entries(value)) {
		const path = at.path === "" ? key : `${at.path}.${key}`;

		walk.paths.add(path);
		collect(child, { path, depth: at.depth + 1 }, walk);
	}
}
