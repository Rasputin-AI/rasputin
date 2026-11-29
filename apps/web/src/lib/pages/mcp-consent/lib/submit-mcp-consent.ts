import { formatAuthError } from '$lib/pages/auth/lib';
import { authClient } from '$lib/shared/auth';

export const submitMcpConsent = async (accept: boolean) => {
	const { error } = await authClient.oauth2.consent({ accept });

	if (error) {
		return { ok: false as const, message: formatAuthError(error.message ?? 'unknown_error') };
	}

	return { ok: true as const };
};
