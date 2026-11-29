import { treaty } from '@elysiajs/eden';
import { API_ORIGIN } from '~core/origin/api-origin';
import type { ApiClient } from './generated/api-client';

function customFetch(input: Parameters<typeof fetch>[0], init: Parameters<typeof fetch>[1] = {}) {
	const request = new Request(input, init);

	const headers = new Headers(request.headers);
	if (typeof window !== 'undefined') {
		headers.set('request-source-url', window.location.href);
	}

	const newRequest = new Request(request, { headers, credentials: 'include' });
	return fetch(newRequest);
}

customFetch.preconnect = fetch.preconnect;

export const api = treaty(API_ORIGIN, {
	fetcher: customFetch,
	onResponse: (response) => {
		if (response.headers.get('content-type')?.includes('application/json')) {
			if (response.ok) {
				return response.json();
			}
			throw response.json();
		}
	},
}) as unknown as ApiClient;
