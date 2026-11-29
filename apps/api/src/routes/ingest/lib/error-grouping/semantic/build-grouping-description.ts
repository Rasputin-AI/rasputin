import type { IngestEvent } from '~core/data-types';
import { repoRelativePathForMatch } from '~core/lib';
import { parameterizeGroupingMessage } from '~core/lib/parameterize-message';
import type { StackFrame } from '~db/schemas';
import { collapseConsecutiveStackFrames } from '../../fingerprint';
import { normalizeFunction } from '../../fingerprint/extract-frames-for-fingerprint';

const GROUPING_FRAME_COUNT = 4;

const groupingFrameLine = (frame: StackFrame): string => {
	const path = repoRelativePathForMatch(frame.filename);
	const fn = normalizeFunction(frame.function);
	const line = frame.lineno ?? '-';
	const column = frame.colno ?? '-';
	return `${path}:${fn}:${line}:${column}`;
};

export const buildGroupingDescription = (event: IngestEvent, contextId: string): string => {
	const frames = collapseConsecutiveStackFrames(event.stack_frames);
	const inApp = frames.filter((frame) => frame.in_app);
	const selected = (inApp.length > 0 ? inApp : frames)
		.slice(0, GROUPING_FRAME_COUNT)
		.map(groupingFrameLine);

	return [
		`type: ${event.type}`,
		`code: ${event.code?.trim() || '-'}`,
		`origin: ${event.origin}`,
		`method: ${event.request?.method?.trim() || '-'}`,
		`route: ${event.request?.route?.trim() || '-'}`,
		'frames:',
		...(selected.length > 0 ? selected : ['-']),
		`message: ${parameterizeGroupingMessage(event.message, contextId)}`,
	].join('\n');
};
