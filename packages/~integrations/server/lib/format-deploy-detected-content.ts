import { buildGithubCommitUrl } from '~core/lib';

const shortCommit = (release: string): string => release.slice(0, 7);

const MISSING_COMMIT_WARNING =
	'This commit is not in the connected GitHub repository. Push it so Rasputin can investigate errors and map source for this release.';

export const formatDeployDetectedContent = (
	release: string,
	repoFullName: string | null,
	commitOnGithub: boolean | null,
): string => {
	const short = shortCommit(release);
	const url = commitOnGithub === false ? null : buildGithubCommitUrl(repoFullName, release);
	const commit = url ? `[${short}](${url})` : `\`${short}\``;
	const lines = ['🚀 **New deployment detected**', '', `**Release:** ${commit}`];

	if (commitOnGithub === false) {
		lines.push('', `⚠️ ${MISSING_COMMIT_WARNING}`);
	}

	return lines.join('\n');
};
