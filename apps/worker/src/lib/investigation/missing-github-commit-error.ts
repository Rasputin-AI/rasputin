import { releaseNotOnGithubMessage } from '~core/lib';

const GIT_MISSING_COMMIT_PATTERN =
	/not our ref|couldn'?t find remote ref|could not find remote ref|unadvertised object|no commit found for sha/i;

export class MissingGithubCommitError extends Error {
	constructor(release: string) {
		super(releaseNotOnGithubMessage(release));
		this.name = 'MissingGithubCommitError';
	}
}

export const isGitMissingRemoteCommit = (error: unknown): boolean => {
	const message = error instanceof Error ? error.message : String(error);
	return GIT_MISSING_COMMIT_PATTERN.test(message);
};
