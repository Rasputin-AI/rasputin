import { normalizeStackFrameFilenamePath } from '~core/lib';
import type { StackFrame } from '~db/schemas';

const VENDOR_PATTERNS = [
	/(^|\/)node_modules\//, // deps, incl. pnpm's nested layout
	/^node:/, // node:internal/process/task_queues
	/^bun:/, // bun:sqlite, bun:ffi
	/^internal\//, // older node stack format
	/^https?:\/\//, // remote imports (deno, esm.sh)
	/(^|\/)\.next\/(server|static)\//, // framework build output
];

const NON_SOURCE = new Set(['', 'native', '<anonymous>', 'unknown location']);

const SDK_MARKER = '/@rasputin-ai/'; // published SDK packages live under node_modules/@rasputin-ai/

/**
 * Determines if a stack frame is considered "in-app" (user code) based on path and known vendor indicators.
 * @param frame StackFrame object
 * @returns boolean -- true if frame belongs to the user's source code.
 */
export const isInApp = (frame: StackFrame): boolean => {
	const path = normalizeStackFrameFilenamePath(frame.filename);

	if (NON_SOURCE.has(path)) return false;
	if (path.includes(SDK_MARKER)) return false;
	if (VENDOR_PATTERNS.some((p) => p.test(path))) return false;

	return true;
};
