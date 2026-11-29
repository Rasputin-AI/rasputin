import { type PageHead, WEB_PAGE_HEAD_BY_PATH } from '~core/constants';
import { normalizePathname } from './normalize-pathname';

export const lookupStaticPage = (pathname: string): { path: string; head: PageHead } | null => {
	const path = normalizePathname(pathname);
	const head = WEB_PAGE_HEAD_BY_PATH[path];
	if (!head) return null;

	return { path, head };
};
