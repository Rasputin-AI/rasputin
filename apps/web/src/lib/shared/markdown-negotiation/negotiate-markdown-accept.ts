import type { BlogPostMeta } from '$lib/pages/blog/lib/parse-blog-post';
import { blogSlugFromPath } from '$lib/shared/seo/blog-slug-from-path';
import { lookupStaticPage } from '$lib/shared/seo/lookup-static-page';
import { markdownAliasHtmlPath, publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
import { htmlDocumentToMarkdown } from './html-document-to-markdown';
import { prefersMarkdownAccept } from './prefers-markdown-accept';

const MARKDOWN_CONTENT_TYPE = 'text/markdown; charset=utf-8';
const BODY_BOUND_HEADERS = new Set([
	'content-type',
	'content-length',
	'content-encoding',
	'etag',
	'last-modified',
	'content-md5',
	'digest',
]);

const hasSessionCookie = (cookie: string | null): boolean =>
	Boolean(cookie && /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/.test(cookie));

const isHtmlResponse = (response: Response): boolean =>
	(response.headers.get('Content-Type') ?? '').toLowerCase().includes('text/html');

const withHeader = (response: Response, name: string, value: string): Response => {
	const headers = new Headers(response.headers);
	headers.set(name, value);

	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
};

const mergeVaryAccept = (response: Response): Response => {
	const vary = response.headers.get('Vary');
	const hasAccept = vary?.split(',').some((value) => value.trim().toLowerCase() === 'accept');
	if (hasAccept) return response;

	return withHeader(response, 'Vary', vary ? `${vary}, Accept` : 'Accept');
};

const copySetCookie = (from: Headers, to: Headers) => {
	for (const cookie of from.getSetCookie()) {
		to.append('Set-Cookie', cookie);
	}
};

const markdownHeaders = (from: Headers): Headers => {
	const headers = new Headers();
	for (const [name, value] of from.entries()) {
		if (BODY_BOUND_HEADERS.has(name.toLowerCase())) continue;
		if (name.toLowerCase() === 'set-cookie') continue;
		headers.append(name, value);
	}

	headers.set('Content-Type', MARKDOWN_CONTENT_TYPE);
	headers.set('Cache-Control', 'private, no-store');

	const vary = headers.get('Vary');
	const hasAccept = vary?.split(',').some((value) => value.trim().toLowerCase() === 'accept');
	if (!hasAccept) {
		headers.set('Vary', vary ? `${vary}, Accept` : 'Accept');
	}

	copySetCookie(from, headers);
	return headers;
};

const isMarkdownEligiblePath = (
	pathname: string,
	publishedBlogPost?: (slug: string) => BlogPostMeta | undefined,
): boolean => {
	const path = publicPagePathname(pathname);
	if (lookupStaticPage(path)?.head.markdown) return true;

	const slug = blogSlugFromPath(path);
	return Boolean(slug && publishedBlogPost?.(slug));
};

export const negotiateMarkdownAccept = async (input: {
	accept: string | null;
	cookie: string | null;
	pathname: string;
	publishedBlogPost?: (slug: string) => BlogPostMeta | undefined;
	resolve: () => Response | Promise<Response>;
	loadHtmlPage?: (htmlPath: string) => Response | Promise<Response>;
}): Promise<Response> => {
	const aliasHtmlPath = markdownAliasHtmlPath(input.pathname);
	const eligible = isMarkdownEligiblePath(input.pathname, input.publishedBlogPost);
	const signedIn = hasSessionCookie(input.cookie);
	const wantsMarkdown =
		eligible && (Boolean(aliasHtmlPath) || (prefersMarkdownAccept(input.accept) && !signedIn));

	let response = await input.resolve();

	if (aliasHtmlPath && eligible && response.status === 404 && input.loadHtmlPage) {
		await response.body?.cancel();
		response = await input.loadHtmlPage(aliasHtmlPath);
	}

	if (!eligible) return response;

	const varied = mergeVaryAccept(response);

	if (!wantsMarkdown || varied.status !== 200 || !isHtmlResponse(varied)) {
		return varied;
	}

	const html = await varied.text();
	return new Response(htmlDocumentToMarkdown(html), {
		status: 200,
		headers: markdownHeaders(varied.headers),
	});
};
