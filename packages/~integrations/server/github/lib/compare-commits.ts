import type { GithubConnection } from './github-connection';
import { parseRepoFullName } from './parse-repo-full-name';

type CompareCommitsResult =
	| {
			status: 'ahead' | 'behind' | 'diverged' | 'identical';
			files: { path: string; status: string; patch: string | null }[];
			commits: { sha: string; message: string }[];
	  }
	| { error: { code: 'sha_not_found' | 'compare_failed'; message: string } };

export async function compareCommits(
	this: GithubConnection,
	repoFullName: string,
	base: string,
	head: string,
): Promise<CompareCommitsResult> {
	const { owner, repo } = parseRepoFullName(repoFullName);
	try {
		const { data } = await this.octokit.rest.repos.compareCommitsWithBasehead({
			owner,
			repo,
			basehead: `${base}...${head}`,
		});

		const files =
			data.files?.map((file) => ({
				path: file.filename,
				status: file.status,
				patch: file.patch ?? null,
			})) ?? [];

		const commits =
			data.commits?.map((commit) => ({
				sha: commit.sha,
				message: commit.commit.message,
			})) ?? [];

		return { status: data.status, files, commits };
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		if (/404|not found/i.test(message)) {
			return {
				error: {
					code: 'sha_not_found',
					message: `SHA not found — history may have been rewritten (${base}...${head}).`,
				},
			};
		}

		return {
			error: {
				code: 'compare_failed',
				message,
			},
		};
	}
}
