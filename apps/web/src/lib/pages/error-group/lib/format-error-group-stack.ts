import type { ErrorGroupDetailSchema } from '~core/data-types';
import type { StackFrame } from '~db/schemas';
import { formatCompactAgo } from './format-error-group-header';

export type ErrorGroupStackRow =
	| { kind: 'frame'; key: string; label: string }
	| { kind: 'collapsed'; key: string; count: number; frames: string[] };

export type ErrorGroupThrowSiteParts = {
	directory: string | null;
	file: string;
	line: number | null;
	functionName: string | null;
};

const formatFrameLabel = (frame: StackFrame): string => {
	const location = frame.lineno == null ? frame.filename : `${frame.filename}:${frame.lineno}`;
	return frame.function ? `${location} · ${frame.function}` : location;
};

const frameKey = (index: number, frame: StackFrame): string => {
	return `frame:${index}:${frame.filename}:${frame.lineno ?? ''}`;
};

const splitFilename = (filename: string): { directory: string | null; file: string } => {
	const normalized = filename.replaceAll('\\', '/');
	const slash = normalized.lastIndexOf('/');
	if (slash === -1) return { directory: null, file: normalized };
	return {
		directory: normalized.slice(0, slash),
		file: normalized.slice(slash + 1),
	};
};

export const formatErrorGroupThrowSite = (
	stack: NonNullable<ErrorGroupDetailSchema['stack']>,
): ErrorGroupThrowSiteParts | null => {
	const frame = stack.frames[stack.throw_frame_index];
	if (!frame) return null;

	const { directory, file } = splitFilename(frame.filename);
	return {
		directory,
		file,
		line: frame.lineno ?? null,
		functionName: frame.function ?? null,
	};
};

export const canFetchErrorGroupStackSnippet = (
	stack: NonNullable<ErrorGroupDetailSchema['stack']>,
): boolean => {
	if (stack.resolution !== 'exact') return false;
	const frame = stack.frames[stack.throw_frame_index];
	return frame?.lineno != null;
};

export const formatErrorGroupCallChainRows = (
	frames: StackFrame[],
	throwFrameIndex: number,
): ErrorGroupStackRow[] => {
	const rows: ErrorGroupStackRow[] = [];
	let libraryFrames: { index: number; label: string }[] = [];

	const flushLibrary = () => {
		if (libraryFrames.length === 0) return;

		const first = libraryFrames[0];
		if (!first) return;

		rows.push({
			kind: 'collapsed',
			key: `library:${first.index}`,
			count: libraryFrames.length,
			frames: libraryFrames.map((item) => item.label),
		});
		libraryFrames = [];
	};

	for (const [index, frame] of frames.entries()) {
		if (index === throwFrameIndex) {
			flushLibrary();
			continue;
		}

		// Index 0 is the stack tip — never fold it into a library collapse.
		if (!frame.in_app && index !== 0) {
			libraryFrames.push({ index, label: formatFrameLabel(frame) });
			continue;
		}

		flushLibrary();
		rows.push({
			kind: 'frame',
			key: frameKey(index, frame),
			label: formatFrameLabel(frame),
		});
	}

	flushLibrary();
	return rows;
};

export const formatErrorGroupStackFootnote = (
	stack: NonNullable<ErrorGroupDetailSchema['stack']>,
): string | null => {
	const parts: string[] = [];

	if (stack.used_fallback) {
		parts.push('No exemplar from this cycle yet — showing the clearest available trace.');
	} else if (!stack.is_latest) {
		const when = formatCompactAgo(stack.occurred_at);
		parts.push(`Clearest example from ${when}, not the most recent occurrence.`);
	}

	if (stack.resolution !== 'exact') {
		parts.push('Line numbers may not match your source — source map was partial or missing.');
	}

	if (parts.length === 0) return null;
	return parts.slice(0, 2).join(' ');
};
