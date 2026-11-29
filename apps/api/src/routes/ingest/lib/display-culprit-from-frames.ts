import type { StackFrame } from '~db/schemas';
import { selectFrames } from './fingerprint/extract-frames-for-fingerprint';
import { selectRuntimeThrowFrame } from './select-runtime-throw-frame';

export const displayCulpritFromFrames = (frames: StackFrame[]): string | null => {
	const chosen =
		selectRuntimeThrowFrame(frames) ?? frames.find((frame) => frame.in_app) ?? frames[0];
	if (!chosen) return null;
	const sourcePath = chosen.source?.packageRelativePath?.replaceAll('\\', '/');
	// Already repo-relative paths lose their prefix unless a /src/ marker is present.
	const filename = sourcePath ? `/${sourcePath}` : chosen.filename;
	return selectFrames([{ ...chosen, filename }])[0] ?? null;
};
