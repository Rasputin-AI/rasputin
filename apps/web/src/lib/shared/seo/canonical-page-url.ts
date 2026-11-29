import { publicPagePathname } from './markdown-alias-path';

export const canonicalPageUrl = (origin: string, pathname: string): string =>
	`${origin}${publicPagePathname(pathname)}`;
