export type GithubFixPatch = { baseSha: string; patch: string };

export type PublishGithubFixPrInput = GithubFixPatch & {
	repoFullName: string;
	branchName: string;
	prNumber: number | null;
	previousFix: GithubFixPatch | null;
	commitMessage: string;
	prTitle: string;
	prBody: string;
};

export type GithubFixPrErrorCode =
	| 'permission_denied'
	| 'repo_not_found'
	| 'github_error'
	| 'invalid_patch'
	| 'branch_changed'
	| 'pr_closed';

export type PublishGithubFixPrResult =
	| { status: 'created' | 'updated' | 'existing'; prNumber: number; prUrl: string }
	| { error: { code: GithubFixPrErrorCode; message: string } };
