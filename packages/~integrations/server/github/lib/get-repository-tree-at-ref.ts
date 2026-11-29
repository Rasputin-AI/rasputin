import { normalizeRepoFilePath } from '~core/lib';
import type { GithubConnection } from './github-connection';
import { githubErrorMessage, githubStatus } from './github-request-error';
import { parseRepoFullName } from './parse-repo-full-name';

type RepositoryTreeResult =
	| { paths: string[]; truncated: boolean }
	| { error: { code: 'not_found' | 'transient' | 'commit_not_found'; message: string } };

export async function getRepositoryTreeAtRef(
	this: GithubConnection,
	repoFullName: string,
	ref: string,
): Promise<RepositoryTreeResult> {
	const { owner, repo } = parseRepoFullName(repoFullName);
	try {
		const { data: commit } = await this.octokit.rest.repos.getCommit({ owner, repo, ref });

		const { data: tree } = await this.octokit.rest.git.getTree({
			owner,
			repo,
			tree_sha: commit.commit.tree.sha,
			recursive: 'true',
		});

		return {
			paths: tree.tree.flatMap((entry) =>
				entry.type === 'blob' && entry.path ? [normalizeRepoFilePath(entry.path)] : [],
			),
			truncated: tree.truncated,
		};
	} catch (error) {
		const message = githubErrorMessage(error);
		const status = githubStatus(error);

		const code =
			status === 422 && /no commit found for sha/i.test(message)
				? 'commit_not_found'
				: status === 404
					? 'not_found'
					: 'transient';

		return { error: { code, message } };
	}
}
