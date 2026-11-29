import { repoRelativePathForMatch } from '~core/lib';
import type { StackFrame } from '~db/schemas';

// ⚠️ FINGERPRINT IDENTITY LOCKSTEP with SDK compute-burst-key.ts.
// FRAME_COUNT and normalizeFunction must stay byte-identical to the SDK copy.
const FRAME_COUNT = 4;

export const normalizeFunction = (raw: string | null | undefined): string => {
	if (!raw) return '';

	const name = raw.trim();
	if (name === '<anonymous>' || name === 'anonymous') return '';

	return name
		.replace(/^(async|new|get|set|bound)\s+/, '')
		.replace(/^Object\./, '')
		.replace(/\s+\[as .+\]$/, '');
};

export const selectFrames = (frames: StackFrame[]): string[] =>
	frames.slice(0, FRAME_COUNT).map((frame) => {
		const path = repoRelativePathForMatch(frame.filename);
		return `${path}:${normalizeFunction(frame.function)}`;
	});
