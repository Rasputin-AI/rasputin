import type { Reroute } from '@sveltejs/kit';
import { markdownAliasHtmlPath } from '$lib/shared/seo/markdown-alias-path';

export const reroute: Reroute = ({ url }) => {
	const htmlPath = markdownAliasHtmlPath(url.pathname);
	if (htmlPath) return htmlPath;
};
