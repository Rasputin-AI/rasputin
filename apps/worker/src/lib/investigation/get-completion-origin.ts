import { API_ORIGIN } from '~core/origin';

export const getCompletionOrigin = () => {
	const origin = process.env.RASPUTIN_WORKSPACE_CALLBACK_ORIGIN ?? API_ORIGIN;
	const url = new URL(origin);

	if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
		throw new Error(
			'Set RASPUTIN_WORKSPACE_CALLBACK_ORIGIN to a public tunnel URL that reaches your local API.',
		);
	}

	return url.origin;
};
