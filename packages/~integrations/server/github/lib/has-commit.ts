import type { GithubConnection } from './github-connection';
import { githubErrorMessage, githubStatus } from './github-request-error';
import { parseRepoFullName } from './parse-repo-full-name';

type HasCommitResult =
	| { exists: true }
	| { exists: false }
	| { error: { code: 'transient'; message: string } };

export async function hasCommit(
	this: GithubConnection,
	repoFullName: string,
	sha: string,
): Promise<HasCommitResult> {
	const { owner, repo } = parseRepoFullName(repoFullName);
	try {
		await this.octokit.request('GET /repos/{owner}/{repo}/commits/{ref}', {
			owner,
			repo,
			ref: sha,
			headers: { accept: 'application/vnd.github.sha' },
		});

		return { exists: true };
	} catch (error) {
		const status = githubStatus(error);
		if (status === 404 || status === 422) return { exists: false };
		return { error: { code: 'transient', message: githubErrorMessage(error) } };
	}
}
