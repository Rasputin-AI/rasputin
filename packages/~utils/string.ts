export const capitalize = (string: string) => {
	return string.charAt(0).toUpperCase() + string.slice(1);
};

export const truncate = (value: string, maxLength: number): string => {
	return value.length <= maxLength ? value : `${value.slice(0, maxLength - 1)}…`;
};

export const getNameInitials = (name: string, maxParts = 2): string => {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, maxParts)
		.map((part) => part[0]?.toUpperCase() ?? '')
		.join('');
};

export const slugify = (string: string) => {
	return string.toLowerCase().replace(/ /g, '-').trim();
};

export const normalize = (string: string) => {
	return string.toLowerCase().trim();
};

export const trimToNull = (value: string | null | undefined): string | null => {
	if (value == null) {
		return null;
	}

	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : null;
};

/**
 * Normalizes text for export column identifiers: trims and removes characters
 * that do not belong in column names (spaces, `*`, `^`, punctuation, etc.).
 * Preserves casing and underscores (snake_case and camelCase headers).
 */
export function normalizeColumnIdentifier(value: string): string {
	return value.trim().replace(/[^a-zA-Z0-9_]/g, '');
}

/**
 * Normalizes text to a lowercase snake_case identifier: whitespace and hyphens
 * become `_`, other symbols are removed, and repeated underscores are collapsed.
 */
export function normalizeSnakeCaseIdentifier(value: string): string {
	return value
		.trim()
		.toLowerCase()
		.replace(/[\s-]+/g, '_')
		.replace(/[^a-z0-9_]/g, '')
		.replace(/_+/g, '_')
		.replace(/^_|_$/g, '');
}
