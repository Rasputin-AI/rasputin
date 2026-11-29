import type { Octokit } from '@octokit/rest';
import { applySandboxPatch } from './apply-sandbox-patch';
import type { GithubFixPatch } from './fix-pr-types';

const readFile = async (
	octokit: Octokit,
	owner: string,
	repo: string,
	path: string,
	ref: string,
) => {
	try {
		const { data } = await octokit.rest.repos.getContent({ owner, repo, path, ref });

		if (Array.isArray(data) || data.type !== 'file' || typeof data.content !== 'string') {
			return null;
		}

		return Buffer.from(data.content.replaceAll('\n', ''), 'base64').toString('utf8');
	} catch (error) {
		if (typeof error === 'object' && error !== null && 'status' in error && error.status === 404) {
			return '';
		}

		throw error;
	}
};

export const buildFixTree = async (
	octokit: Octokit,
	owner: string,
	repo: string,
	fix: GithubFixPatch,
): Promise<{ sha: string } | { error: string }> => {
	const { data: base } = await octokit.rest.git.getCommit({ owner, repo, commit_sha: fix.baseSha });
	if (!fix.patch.trim()) return { sha: base.tree.sha };

	const files = await applySandboxPatch(fix.patch, (path) =>
		readFile(octokit, owner, repo, path, fix.baseSha),
	);

	if (!Array.isArray(files)) return files;

	const tree = await Promise.all(
		files.map(async (file) => {
			const blob =
				file.content === null
					? null
					: await octokit.rest.git.createBlob({
							owner,
							repo,
							content: file.content,
							encoding: 'utf-8',
						});

			return {
				path: file.path,
				mode: '100644' as const,
				type: 'blob' as const,
				sha: blob?.data.sha ?? null,
			};
		}),
	);

	// Rebuild from the deploy tree: a cumulative revision may revert files changed by the previous fix.
	const { data } = await octokit.rest.git.createTree({
		owner,
		repo,
		base_tree: base.tree.sha,
		tree,
	});

	return { sha: data.sha };
};
