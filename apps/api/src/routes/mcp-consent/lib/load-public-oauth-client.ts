import { auth } from '@/auth';
import { API_ORIGIN } from '~core/origin';
import { type PublicOAuthClient, publicOAuthClientSchema } from './public-oauth-client';

export const loadPublicOAuthClient = async (
	clientId: string,
	headers: Headers,
): Promise<PublicOAuthClient | null> => {
	const url = new URL('/api/auth/oauth2/public-client', API_ORIGIN);
	url.searchParams.set('client_id', clientId);

	const response = await auth.handler(
		new Request(url, {
			method: 'GET',
			headers: { cookie: headers.get('cookie') ?? '' },
		}),
	);
	if (!response.ok) return null;

	const parsed = publicOAuthClientSchema.safeParse(await response.json());
	return parsed.success ? parsed.data : null;
};
