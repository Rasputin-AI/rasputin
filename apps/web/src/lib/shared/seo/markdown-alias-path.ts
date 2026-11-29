import { ROUTES } from '~core/constants';
import { blogSlugFromPath } from './blog-slug-from-path';
import { lookupStaticPage } from './lookup-static-page';
import { normalizePathname } from './normalize-pathname';

const MARKDOWN_ALIAS_SUFFIX = '.md';

const htmlPathFromMarkdownAlias = (pathname: string): string | null => {
	const path = normalizePathname(pathname);
	if (path === ROUTES.web.agentOnboarding) return null;
	if (!path.endsWith(MARKDOWN_ALIAS_SUFFIX)) return null;
	if (path === '/index.md') return '/';

	const htmlPath = path.slice(0, -MARKDOWN_ALIAS_SUFFIX.length);
	if (!htmlPath.startsWith('/') || htmlPath === '/' || htmlPath.endsWith('/')) return null;

	return htmlPath;
};

export const markdownAliasPath = (htmlPath: string): string => {
	const path = normalizePathname(htmlPath);
	return path === '/' ? '/index.md' : `${path}${MARKDOWN_ALIAS_SUFFIX}`;
};

export const markdownAliasHtmlPath = (pathname: string): string | null => {
	const htmlPath = htmlPathFromMarkdownAlias(pathname);
	if (!htmlPath) return null;
	if (lookupStaticPage(htmlPath)?.head.markdown) return htmlPath;
	if (blogSlugFromPath(htmlPath)) return htmlPath;

	return null;
};

export const publicPagePathname = (pathname: string): string =>
	markdownAliasHtmlPath(pathname) ?? normalizePathname(pathname);
