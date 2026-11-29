import { truncate } from '~utils/string';

const HEADLINE_MAX_LENGTH = 80;

const collapseWhitespace = (value: string): string => value.replace(/\s+/g, ' ').trim();

export const sanitizeErrorGroupHeadline = (value: string): string | null => {
	const collapsed = collapseWhitespace(value);
	if (!collapsed) return null;
	return truncate(collapsed, HEADLINE_MAX_LENGTH);
};

export const errorGroupHeadline = (headline: string | null, message: string): string => {
	return (
		sanitizeErrorGroupHeadline(headline ?? '') ??
		truncate(collapseWhitespace(message), HEADLINE_MAX_LENGTH)
	);
};
