import { isGitSha } from './is-git-sha';
import { normalizeRepoFilePath } from './normalize-repo-file-path';

export const buildGithubPrUrl = (
	repoFullName: string | null,
	prNumber: number | null,
): string | null => {
	if (!repoFullName || !prNumber) return null;
	return `https://github.com/${repoFullName}/pull/${prNumber}`;
};

export const buildGithubCommitUrl = (
	repoFullName: string | null,
	sha: string | null,
): string | null => {
	if (!repoFullName || !sha) return null;
	const trimmed = sha.trim();
	if (!isGitSha(trimmed)) return null;
	return `https://github.com/${repoFullName}/commit/${trimmed}`;
};

export const buildGithubFileUrl = (
	repoFullName: string | null,
	sha: string | null,
	path: string | null,
	line?: number,
): string | null => {
	if (!repoFullName || !sha || !path) return null;

	const trimmed = sha.trim();
	if (!isGitSha(trimmed)) return null;

	const normalized = normalizeRepoFilePath(path);
	if (!normalized || normalized.split('/').includes('..')) return null;

	const encodedPath = normalized.split('/').map(encodeURIComponent).join('/');
	const url = `https://github.com/${repoFullName}/blob/${trimmed}/${encodedPath}`;

	if (!line || line < 1) return url;
	return `${url}#L${line}`;
};
