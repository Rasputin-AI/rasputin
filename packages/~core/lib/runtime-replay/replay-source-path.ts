/**
 * Replay source paths arrive from Node stacks, browser remaps, and Windows
 * customers. Compare them after the same slash-and-dot normalization.
 */
export const normalizeReplaySourcePath = (path: string): string =>
	path.replaceAll('\\', '/').replace(/^\.\//, '');

const pathParts = (path: string): { normalized: string; parts: string[] } => {
	const normalized = normalizeReplaySourcePath(path);
	return { normalized, parts: normalized.split('/').filter(Boolean) };
};

export const replaySourcePathsEqual = (left: string, right: string): boolean => {
	const a = pathParts(left);
	const b = pathParts(right);
	if (a.normalized === b.normalized) return true;
	const shorter = a.parts.length <= b.parts.length ? a : b;
	const longer = shorter === a ? b : a;
	// Stack remaps and manifest functions often disagree on apps/ vs src/ prefixes.
	if (shorter.parts.length < 2) return false;
	return longer.normalized.endsWith(`/${shorter.normalized}`);
};

export const throwLineForOpenSource = (
	throwSite: { path: string; line: number } | null,
	openPath: string | null,
): number | null => {
	if (!throwSite || !openPath) return null;
	return replaySourcePathsEqual(throwSite.path, openPath) ? throwSite.line : null;
};
