import { parseUnifiedDiff, type UnifiedDiffFile } from '~core/lib/parse-unified-diff';

export const parseInvestigationDiff = (patch: string, path: string): UnifiedDiffFile[] => {
	const normalized = patch.replaceAll('\r\n', '\n');
	const files = parseUnifiedDiff(normalized);
	if (files.length) return files;

	// OpenCode returns Index headers or bare hunks instead of Git file headers.
	return normalized
		.split(/(?=^Index: )/m)
		.filter(Boolean)
		.map((fragment) => {
			const filePath = (fragment.match(/^Index: (.+)/m)?.[1] ?? path).replace(/^\/repo\//, '');
			const firstHunk = fragment.search(/^@@ -\d/m);

			if (firstHunk >= 0) {
				const header = `diff --git ${JSON.stringify(`a/${filePath}`)} ${JSON.stringify(`b/${filePath}`)}`;
				const file = parseUnifiedDiff(`${header}\n${fragment.slice(firstHunk)}`)[0];
				if (file) return file;
			}

			// In-progress patch inputs may lack line numbers. Preserve their contents.
			return {
				path: filePath,
				patch: fragment,
				binary: false,
				status: 'modified',
				hunks: [
					{
						old_start: 0,
						old_lines: 0,
						new_start: 0,
						new_lines: 0,
						lines: fragment.split('\n').map((line) => {
							const added = line.startsWith('+') && !line.startsWith('+++');
							const deleted = line.startsWith('-') && !line.startsWith('---');

							return {
								kind: added ? 'added' : deleted ? 'deleted' : 'context',
								old_line: null,
								new_line: null,
								text: added || deleted || line.startsWith(' ') ? line.slice(1) : line,
							};
						}),
					},
				],
			} satisfies UnifiedDiffFile;
		});
};
