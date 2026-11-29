import { highlightCodeFromPath } from '$lib/shared/highlight-code';
import type { UnifiedDiffHunk } from '~core/lib/parse-unified-diff';

type HighlightedSegment = {
	className: string | null;
	text: string;
};

const entities: Record<string, string> = {
	'&amp;': '&',
	'&lt;': '<',
	'&gt;': '>',
	'&quot;': '"',
	'&#x27;': "'",
	'&#39;': "'",
};

const splitHighlightedLines = (code: string, path: string): HighlightedSegment[][] => {
	const html = highlightCodeFromPath(code, path);
	const lines: HighlightedSegment[][] = [[]];
	const classNames: string[] = [];
	let cursor = 0;

	const appendText = (text: string) => {
		for (const [index, line] of text.split('\n').entries()) {
			if (index > 0) lines.push([]);
			if (!line) continue;

			lines.at(-1)?.push({
				className: classNames.at(-1) ?? null,
				text: line.replace(
					/&(?:amp|lt|gt|quot|#x27|#39);/g,
					(entity) => entities[entity] ?? entity,
				),
			});
		}
	};

	// Keep token styles across newlines without rendering raw HTML in the diff.
	for (const match of html.matchAll(/<span class="([^"]+)">|<\/span>/g)) {
		appendText(html.slice(cursor, match.index));
		if (match[1]) classNames.push(match[1]);
		else classNames.pop();
		cursor = match.index + match[0].length;
	}
	appendText(html.slice(cursor));

	return lines;
};

export const highlightInvestigationDiff = (hunk: UnifiedDiffHunk, path: string) => {
	const highlightVersion = (excluded: 'added' | 'deleted') =>
		splitHighlightedLines(
			hunk.lines
				.filter((line) => line.kind !== excluded)
				.map((line) => line.text)
				.join('\n'),
			path,
		);

	const before = highlightVersion('added');
	const after = highlightVersion('deleted');

	let oldIndex = 0;
	let newIndex = 0;

	return {
		...hunk,
		lines: hunk.lines.map((line) => {
			const segments = line.kind === 'deleted' ? before[oldIndex] : after[newIndex];
			if (line.kind !== 'added') oldIndex += 1;
			if (line.kind !== 'deleted') newIndex += 1;

			return { ...line, segments: segments ?? [{ className: null, text: line.text }] };
		}),
	};
};
