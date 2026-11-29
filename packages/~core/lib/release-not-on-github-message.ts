export const releaseNotOnGithubMessage = (release: string): string => {
	const short = release.trim().slice(0, 7);
	return `This release commit (${short}) is not on GitHub, so the investigation cannot run. Push the commit, then try again.`;
};
