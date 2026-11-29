import { normalizeRepoFilePath } from '~core/lib';
import type { GithubConnection } from './github-connection';
import { githubStatus } from './github-request-error';
import { parseRepoFullName } from './parse-repo-full-name';

type GetFileAtRefResult =
	| { content: string }
	| { error: { code: 'not_found' | 'transient'; message: string } };

export async function getFileAtRef(
	this: GithubConnection,
	repoFullName: string,
	path: string,
	ref: string,
): Promise<GetFileAtRefResult> {
	const { owner, repo } = parseRepoFullName(repoFullName);
	const repoPath = normalizeRepoFilePath(path);

	try {
		const { data } = await this.octokit.rest.repos.getContent({
			owner,
			repo,
			path: repoPath,
			ref,
		});

		if (Array.isArray(data) || data.type !== 'file') {
			return {
				error: {
					code: 'not_found',
					message: `Path is not a file: ${repoPath}`,
				},
			};
		}

		// Contents API omits `content` above 1MB — treat as a confirmed miss.
		if (!('content' in data) || typeof data.content !== 'string') {
			return {
				error: {
					code: 'not_found',
					message: `File content unavailable (likely over 1MB): ${repoPath}`,
				},
			};
		}

		return {
			content: Buffer.from(data.content, 'base64').toString('utf8'),
		};
	} catch (error) {
		const status = githubStatus(error);
		const message = error instanceof Error ? error.message : String(error);

		if (status === 404) {
			return {
				error: {
					code: 'not_found',
					message: `File not found at ${repoPath}@${ref}`,
				},
			};
		}

		return {
			error: {
				code: 'transient',
				message,
			},
		};
	}
}
