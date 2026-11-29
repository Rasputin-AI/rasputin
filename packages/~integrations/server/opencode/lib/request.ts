export type OpenCodeConnection = {
	serverUrl: string;
	password: string;
	directory: string;
};

export const request = async (
	client: OpenCodeConnection,
	path: string,
	init: RequestInit = {},
): Promise<Response> => {
	const url = new URL(path, client.serverUrl);
	url.searchParams.set('directory', client.directory);

	const headers = new Headers(init.headers);
	headers.set(
		'Authorization',
		`Basic ${Buffer.from(`opencode:${client.password}`).toString('base64')}`,
	);
	headers.set('x-opencode-directory', client.directory);
	if (init.body) headers.set('Content-Type', 'application/json');

	try {
		const response = await fetch(url, {
			...init,
			headers,
			signal: init.signal ?? AbortSignal.timeout(15_000),
		});

		if (!response.ok) {
			await response.body?.cancel();
			throw new Error(
				`OpenCode ${init.method ?? 'GET'} ${url.pathname} failed: HTTP ${response.status}`,
			);
		}

		return response;
	} catch (error) {
		if (
			error instanceof Error &&
			(error.name === 'TimeoutError' || error.message === 'The operation timed out.')
		) {
			throw new Error(`OpenCode ${init.method ?? 'GET'} ${url.pathname} timed out`);
		}
		throw error;
	}
};

export const requestJson = async <T>(
	client: OpenCodeConnection,
	path: string,
	init?: RequestInit,
): Promise<T> => {
	return (await request(client, path, init)).json() as T;
};
