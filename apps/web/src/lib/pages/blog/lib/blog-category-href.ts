import { ROUTES } from '~core/constants';

export const blogCategoryHref = (categorySlug?: string): string => {
	if (!categorySlug) return ROUTES.web.blog;
	return `${ROUTES.web.blog}?category=${encodeURIComponent(categorySlug)}`;
};
