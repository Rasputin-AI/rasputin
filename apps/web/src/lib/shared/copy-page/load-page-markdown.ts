import { markdownAliasPath } from '$lib/shared/seo/markdown-alias-path';

export const loadPageMarkdown = async (pathname: string): Promise<string> => {
	const response = await fetch(markdownAliasPath(pathname));
	const contentType = response.headers.get('content-type') ?? '';
	if (!response.ok || !contentType.toLowerCase().includes('text/markdown')) {
		throw new Error(`Markdown is unavailable for ${pathname}`);
	}

	return response.text();
};
