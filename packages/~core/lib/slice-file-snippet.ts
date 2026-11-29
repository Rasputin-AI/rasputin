export const sliceFileSnippet = (
	content: string,
	targetLine: number,
	contextLines = 3,
): { start_line: number; end_line: number; content: string } => {
	const lines = content.split('\n');
	const startLine = Math.max(1, targetLine - contextLines);
	const endLine = Math.min(lines.length, targetLine + contextLines);
	const slice = lines.slice(startLine - 1, endLine);

	return {
		start_line: startLine,
		end_line: endLine,
		content: slice.join('\n'),
	};
};
