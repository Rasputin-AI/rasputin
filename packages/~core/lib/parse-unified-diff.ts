type UnifiedDiffLine = {
	kind: 'context' | 'deleted' | 'added';
	old_line: number | null;
	new_line: number | null;
	text: string;
};

export type UnifiedDiffHunk = {
	old_start: number;
	old_lines: number;
	new_start: number;
	new_lines: number;
	lines: UnifiedDiffLine[];
};

export type UnifiedDiffFile = {
	path: string;
	hunks: UnifiedDiffHunk[];
	patch: string;
	binary: boolean;
	status: 'added' | 'deleted' | 'renamed' | 'modified';
};

const hunkHeaderPattern = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

const decodeGitPath = (path: string): string => {
	if (!path.startsWith('"')) return path;

	// Older patches can contain Git's octal-escaped UTF-8 filenames.
	const quoted = path.replace(/(?:\\[0-7]{3})+/g, (escaped) => {
		const bytes = escaped.match(/[0-7]{3}/g)?.map((byte) => Number.parseInt(byte, 8)) ?? [];
		return JSON.stringify(new TextDecoder().decode(new Uint8Array(bytes))).slice(1, -1);
	});

	return JSON.parse(quoted);
};

const stripGitPath = (path: string): string | null => {
	const decoded = decodeGitPath(path.replace(/\t$/, ''));
	if (!decoded || decoded === '/dev/null') return null;
	if (decoded.startsWith('a/') || decoded.startsWith('b/')) return decoded.slice(2);
	return decoded;
};

const pathFromDiffGitLine = (line: string): string | null => {
	const match = /^diff --git ("(?:\\.|[^"\\])*"|a\/.*?) ("(?:\\.|[^"\\])*"|b\/.*)$/.exec(line);
	if (!match) return null;
	return stripGitPath(match[2] ?? '');
};

const parseHunk = (header: string, body: string[]): UnifiedDiffHunk | null => {
	const match = hunkHeaderPattern.exec(header);
	if (!match) return null;

	const oldStart = Number(match[1]);
	const oldLines = match[2] === undefined ? 1 : Number(match[2]);
	const newStart = Number(match[3]);
	const newLines = match[4] === undefined ? 1 : Number(match[4]);
	let oldLine = oldStart;
	let newLine = newStart;
	const lines: UnifiedDiffLine[] = [];

	for (const line of body) {
		if (line.startsWith('\\')) continue;

		const marker = line[0];
		const text = line.slice(1);
		if (marker === ' ') {
			lines.push({ kind: 'context', old_line: oldLine, new_line: newLine, text });
			oldLine += 1;
			newLine += 1;
			continue;
		}
		if (marker === '-') {
			lines.push({ kind: 'deleted', old_line: oldLine, new_line: null, text });
			oldLine += 1;
			continue;
		}
		if (marker === '+') {
			lines.push({ kind: 'added', old_line: null, new_line: newLine, text });
			newLine += 1;
		}
	}

	return {
		old_start: oldStart,
		old_lines: oldLines,
		new_start: newStart,
		new_lines: newLines,
		lines,
	};
};

export const parseUnifiedDiff = (patch: string): UnifiedDiffFile[] => {
	const rawLines = patch.replaceAll('\r\n', '\n').split('\n');
	const files: UnifiedDiffFile[] = [];
	let index = 0;

	while (index < rawLines.length) {
		const gitLine = rawLines[index];
		if (!gitLine?.startsWith('diff --git ')) {
			index += 1;
			continue;
		}

		let path = pathFromDiffGitLine(gitLine);
		const startIndex = index;
		let oldPath: string | null = null;
		let newPath: string | null = null;
		let isBinary = false;
		let status: UnifiedDiffFile['status'] = 'modified';
		index += 1;

		while (
			index < rawLines.length &&
			!rawLines[index]?.startsWith('diff --git ') &&
			!rawLines[index]?.startsWith('@@ ')
		) {
			const line = rawLines[index] ?? '';
			if (line.startsWith('--- ')) oldPath = stripGitPath(line.slice(4));
			if (line.startsWith('+++ ')) newPath = stripGitPath(line.slice(4));
			if (line.startsWith('new file mode ')) status = 'added';
			if (line.startsWith('deleted file mode ')) status = 'deleted';
			if (line.startsWith('rename to ')) {
				status = 'renamed';
				path = decodeGitPath(line.slice(10));
			}
			if (line.startsWith('Binary files ') || line.startsWith('GIT binary patch')) {
				isBinary = true;
			}
			index += 1;
		}

		path = newPath ?? oldPath ?? path;
		const hunks: UnifiedDiffHunk[] = [];

		while (index < rawLines.length && rawLines[index]?.startsWith('@@ ')) {
			const header = rawLines[index] ?? '';
			index += 1;
			const body: string[] = [];
			while (
				index < rawLines.length &&
				!rawLines[index]?.startsWith('@@ ') &&
				!rawLines[index]?.startsWith('diff --git ')
			) {
				body.push(rawLines[index] ?? '');
				index += 1;
			}

			const hunk = parseHunk(header, body);
			if (hunk && hunk.lines.length > 0) hunks.push(hunk);
		}

		if (path) {
			files.push({
				path,
				hunks,
				patch: rawLines.slice(startIndex, index).join('\n'),
				binary: isBinary,
				status,
			});
		}
	}

	return files;
};
