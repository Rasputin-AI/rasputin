import { ROUTES } from '~core/constants';
import { normalizePathname } from './normalize-pathname';

export const blogSlugFromPath = (pathname: string): string | null => {
	const path = normalizePathname(pathname);
	const prefix = `${ROUTES.web.blog}/`;
	if (!path.startsWith(prefix)) return null;

	const slug = path.slice(prefix.length);
	if (!slug || slug.includes('/')) return null;

	return slug;
};
