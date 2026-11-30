export const formatFunctionSourceLocation = (
	path: string | null,
	sourceRange: { start_line: number; start_column: number } | null,
): string =>
	path && sourceRange
		? `${path}:${sourceRange.start_line}:${sourceRange.start_column}`
		: (path ?? 'Source location unavailable');
