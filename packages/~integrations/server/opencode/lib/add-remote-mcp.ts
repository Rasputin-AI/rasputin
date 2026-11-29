import { type OpenCodeConnection, requestJson } from './request';

type OpenCodeMcpStatus = {
	status: string;
	error?: string;
};

export async function addRemoteMcp(
	this: OpenCodeConnection,
	name: string,
	config: {
		type: 'remote';
		url: string;
		enabled: boolean;
		oauth: false;
		timeout?: number;
		headers: Record<string, string>;
	},
) {
	return requestJson<Record<string, OpenCodeMcpStatus>>(this, '/mcp', {
		method: 'POST',
		body: JSON.stringify({ name, config }),
		signal: AbortSignal.timeout(20_000),
	});
}
