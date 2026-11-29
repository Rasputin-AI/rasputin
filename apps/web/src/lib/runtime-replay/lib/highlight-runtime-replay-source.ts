import { highlightCodeFromPath } from '$lib/shared/highlight-code';

type HighlightedReplaySourceLine = {
	lineNo: number;
	html: string;
	isSelected: boolean;
	isMarked: boolean;
	isThrow: boolean;
};

type HighlightedSourceCache = {
	path: string;
	htmlLines: string[];
};

const highlightedSourceByLines = new WeakMap<readonly string[], HighlightedSourceCache>();

export const highlightReplaySourceHtml = (path: string, lines: readonly string[]): string[] => {
	const cached = highlightedSourceByLines.get(lines);
	if (cached && cached.path === path) return cached.htmlLines;

	const htmlLines = highlightCodeFromPath(lines.join('\n'), path).split('\n');
	highlightedSourceByLines.set(lines, { path, htmlLines });
	return htmlLines;
};

export const highlightRuntimeReplaySource = (input: {
	path: string;
	lines: string[];
	selectedLine: number | null;
	markedLines: readonly number[];
	throwLine: number | null;
}): HighlightedReplaySourceLine[] => {
	const htmlLines = highlightReplaySourceHtml(input.path, input.lines);
	const marked = new Set(input.markedLines);

	return input.lines.map((line, index) => {
		const lineNo = index + 1;
		return {
			lineNo,
			html: htmlLines[index] ?? line,
			isSelected: lineNo === input.selectedLine,
			isMarked: marked.has(lineNo),
			isThrow: lineNo === input.throwLine,
		};
	});
};
