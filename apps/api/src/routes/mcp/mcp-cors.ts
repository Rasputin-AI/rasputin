import { localhostAllowedOrigins, originValidationResponse } from '@modelcontextprotocol/server';
import { API_ORIGIN, WEB_ORIGIN } from '~core/origin';

const MCP_ALLOW_HEADERS =
	'Authorization, Content-Type, MCP-Protocol-Version, MCP-Session-Id, Mcp-Method, Mcp-Name, Last-Event-ID';

const MCP_EXPOSE_HEADERS = 'WWW-Authenticate, MCP-Session-Id';

const originHostname = (origin: string) => {
	try {
		return new URL(origin).hostname;
	} catch {
		return null;
	}
};

const mcpAllowedOriginHostnames = (() => {
	const hostnames = new Set(localhostAllowedOrigins());

	for (const origin of [WEB_ORIGIN, API_ORIGIN]) {
		const hostname = originHostname(origin);
		if (hostname) hostnames.add(hostname);
	}

	return [...hostnames];
})();

export const mcpOriginRejection = (request: Request) => {
	return originValidationResponse(request, mcpAllowedOriginHostnames);
};

export const mcpPreflightResponse = (request: Request) => {
	const rejected = mcpOriginRejection(request);
	if (rejected) return rejected;

	const origin = request.headers.get('origin');

	const headers = new Headers({
		'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
		'Access-Control-Allow-Headers': MCP_ALLOW_HEADERS,
		'Access-Control-Expose-Headers': MCP_EXPOSE_HEADERS,
		'Access-Control-Max-Age': '86400',
	});

	if (origin) {
		headers.set('Access-Control-Allow-Origin', origin);
		headers.set('Vary', 'Origin');
	}

	return new Response(null, { status: 204, headers });
};

export const withMcpCors = (request: Request, response: Response) => {
	const origin = request.headers.get('origin');
	if (!origin) return response;
	if (mcpOriginRejection(request)) return response;

	const headers = new Headers(response.headers);

	headers.set('Access-Control-Allow-Origin', origin);
	headers.set('Access-Control-Expose-Headers', MCP_EXPOSE_HEADERS);
	headers.append('Vary', 'Origin');

	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
};
