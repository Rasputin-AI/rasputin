import { hasSignedOAuthQuery } from '$lib/shared/auth';

export const resolveEmailAuthCallbackUrl = (url: URL, fallbackPath: string): string | undefined => {
	if (hasSignedOAuthQuery(url)) return undefined;
	return `${url.origin}${fallbackPath}`;
};

export const resolveSocialAuthCallbackUrl = (url: URL, fallbackPath: string): string => {
	if (hasSignedOAuthQuery(url)) return url.href;
	return `${url.origin}${fallbackPath}`;
};
