import type { PendingResolutionType } from '~db/schemas';

export const getPendingResolutionCommitMessage = (): string =>
	'Enter the commit SHA that contains the fix. We will mark this error resolved once that commit is deployed.';

export const getPendingResolutionNextReleaseMessage = (): string =>
	'We will mark this error resolved on your next deploy after now. Deploys that were already detected before you confirm will not count.';

export const getPendingResolutionSuccessMessage = (type: PendingResolutionType): string => {
	if (type === 'commit') {
		return 'We will resolve this error when that commit is deployed.';
	}

	return 'We will resolve this error on your next deploy.';
};
