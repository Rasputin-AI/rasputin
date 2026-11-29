import type { StackFrame } from '~db/schemas';

export const selectRuntimeThrowFrame = (frames: StackFrame[]): StackFrame | null => {
	const remapped = frames.filter(
		(frame) => frame.source?.packageRelativePath && frame.lineno != null,
	);

	return remapped.find((frame) => frame.in_app) ?? remapped[0] ?? null;
};
