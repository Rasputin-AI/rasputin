import type { CodeSnippet } from '~core/data-types';
import { highlightCodeFromPath } from '../../highlight-code';

export const highlightCodeSnippet = (snippet: CodeSnippet) => {
	const htmlLines = highlightCodeFromPath(snippet.lines.join('\n'), snippet.path).split('\n');

	return snippet.lines.map((_, index) => {
		const lineNo = snippet.start_line + index;

		return { lineNo, html: htmlLines[index] ?? '', isTarget: lineNo === snippet.target_line };
	});
};
