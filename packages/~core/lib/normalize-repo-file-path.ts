/** Normalize a path for the GitHub Contents API (repo-relative). */
export const normalizeRepoFilePath = (path: string): string => {
	return path.replace(/\\/g, '/').replace(/^\/+/, '');
};
