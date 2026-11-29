import { oauthProviderClient } from '@better-auth/oauth-provider/client';
import { stripeClient } from '@better-auth/stripe/client';
import { createAuthClient } from 'better-auth/client';
import { emailOTPClient, organizationClient } from 'better-auth/client/plugins';
import { API_ORIGIN } from '~core/origin/api-origin';
import { runtimePublicFeatures } from '~core/origin/runtime-origins';

export const authClient = createAuthClient({
	baseURL: API_ORIGIN,
	plugins: [
		emailOTPClient(),
		organizationClient(),
		...(runtimePublicFeatures.stripe ? [stripeClient({ subscription: true })] : []),
		oauthProviderClient(),
	],
});
