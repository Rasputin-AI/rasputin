import { toasts } from '~ui/lib/toasts';
import { connectToolkit } from './connect-toolkit';

export const startToolkitConnect = async (
	toolkitSlug: string,
	displayName: string,
	returnTo: string,
): Promise<void> => {
	const result = await connectToolkit(toolkitSlug, displayName, returnTo);

	if (!result.success || !result.url) {
		toasts.error(result.errorMessage ?? 'Failed to start toolkit connection');
		return;
	}

	window.location.href = result.url;
};
