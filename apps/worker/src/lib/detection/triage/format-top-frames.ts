import type { StackFrame } from '~db/schemas';
import { TOP_FRAME_COUNT } from '../config/detection-config';

const frameLabel = (frame: StackFrame): string => {
	const path = frame.filename.split('/').pop() ?? frame.filename;
	return frame.function ? `${path}:${frame.function}` : path;
};

/** Human-readable top frames for triage prompts — prefers in-app frames. */
export const formatTopFrames = (frames: StackFrame[]): string[] => {
	const inApp = frames.filter((frame) => frame.in_app);
	const selected = inApp.length > 0 ? inApp : frames;
	return selected.slice(0, TOP_FRAME_COUNT).map(frameLabel);
};
