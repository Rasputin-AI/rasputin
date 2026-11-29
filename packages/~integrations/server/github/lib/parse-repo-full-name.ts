type GithubRepoRef = {
	owner: string;
	repo: string;
};

export const parseRepoFullName = (repoFullName: string): GithubRepoRef => {
	const [owner, repo] = repoFullName.split('/');
	if (!owner || !repo) throw new Error(`Invalid repo_full_name: ${repoFullName}`);
	return { owner, repo };
};
