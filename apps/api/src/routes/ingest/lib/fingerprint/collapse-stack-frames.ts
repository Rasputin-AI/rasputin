import { normalizeStackFrameFilenamePath } from '~core/lib';
import type { StackFrame } from '~db/schemas';

const frameKey = (f: StackFrame): string => {
	return `${normalizeStackFrameFilenamePath(f.filename)}#${f.function ?? ''}`;
};

// ⚠️ FINGERPRINT IDENTITY LOCKSTEP with SDK compute-burst-key collapseConsecutive.
export const collapseConsecutiveStackFrames = (frames: StackFrame[]): StackFrame[] => {
	const out: StackFrame[] = [];
	let previousKey: string | null = null;

	for (const frame of frames) {
		const key = frameKey(frame);
		if (key !== previousKey) {
			out.push(frame);
			previousKey = key;
		}
	}

	return out;
};
