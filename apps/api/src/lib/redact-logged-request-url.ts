const stripSearch = (path: string) =>
	path.startsWith('/api/auth') ||
	path === '/mcp' ||
	path.startsWith('/.well-known/') ||
	path.includes('mcp-consent');

export const redactLoggedRequestUrl = (url: string) => {
	try {
		const parsed = new URL(url);
		if (stripSearch(parsed.pathname)) parsed.search = '';
		return parsed.toString();
	} catch {
		return url;
	}
};

export const shouldLogRequestQuery = (path: string) => !stripSearch(path);
