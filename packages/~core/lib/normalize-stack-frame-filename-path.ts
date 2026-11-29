/**
 * Normalizes a stack frame filename path by removing file:// protocol, windows separators, and query strings.
 */
export const normalizeStackFrameFilenamePath = (raw: string | null | undefined): string => {
	if (!raw) return '';

	const replaced = raw.replace(/^file:\/\//, '').replace(/\\/g, '/');

	const split = replaced.split('?');
	return (split[0] ?? '').trim();
};
