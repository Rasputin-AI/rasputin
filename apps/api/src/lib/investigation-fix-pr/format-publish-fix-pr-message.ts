import type { PublishInvestigationFixPrResult } from './publish-investigation-fix-pr';

export const formatPublishFixPrMessage = (result: PublishInvestigationFixPrResult): string => {
	switch (result.status) {
		case 'created':
			return `Opened fix PR #${result.prNumber}.`;
		case 'updated':
			return `Updated fix PR #${result.prNumber}.`;
		case 'existing':
			return `Fix PR #${result.prNumber} is up to date.`;
		case 'not_found':
			return 'Investigation not found.';
		case 'not_completed':
			return 'The initial investigation is not complete yet.';
		case 'read_only':
			return 'This conversation is read-only. Its pull request cannot be created or updated.';
		case 'not_eligible':
			return 'A code fix with medium or high confidence is required.';
		case 'fix_not_ready':
			return 'Wait for the agent to finish preparing the fix.';
		case 'stale_revision':
			return 'The fix changed. Refresh and review the latest changes before publishing.';
		case 'invalid_patch':
			return 'The fix could not be applied to its original commit.';
		case 'branch_changed':
			return 'The PR branch changed outside Rasputin. Review it on GitHub before updating.';
		case 'pr_closed':
			return 'This PR has been closed or merged and cannot be updated.';
		case 'no_github':
			return 'Connect a GitHub repository to this project first.';
		case 'permission_denied':
			return 'The GitHub app needs write access to repository contents and pull requests. Update its permissions and accept them on your installation.';
		case 'repo_not_found':
			return 'The linked repository was not found or the GitHub app cannot access it.';
		case 'github_error':
			return `Could not publish the fix: ${result.message}`;
	}
};
