import type { FingerprintIdentity, IngestEvent } from '~core/data-types';
import { identityNeedsMessageTemplate } from '~core/lib';
import { parameterizeMessage } from '~core/lib/parameterize-message';
import { collapseConsecutiveStackFrames, FINGERPRINT_VERSION, selectFrames } from '.';

// Culprit identity for grouping descriptions. SDK burst keys are local
// suppression only: they include route, method, and parameterized message.

const fingerprintMessage = (event: IngestEvent, contextId: string): string | null => {
	if (!identityNeedsMessageTemplate(event.type, event.code)) return null;
	return parameterizeMessage(event.message, contextId);
};

export const createFingerprintIdentity = (
	event: IngestEvent,
	contextId: string,
): FingerprintIdentity => {
	const base = {
		version: FINGERPRINT_VERSION,
		origin: event.origin,
		type: event.type,
		code: event.code ?? null,
	};

	const frames = collapseConsecutiveStackFrames(event.stack_frames);

	// Trust the SDK's in_app flag. Recomputing via isInApp would diverge
	// (e.g. .next/, monorepo paths) and drop matching summaries.
	const inApp = frames.filter((frame) => frame.in_app);

	const message = fingerprintMessage(event, contextId);

	if (inApp.length > 0) {
		return { ...base, tier: 'in_app', frames: selectFrames(inApp), message };
	}

	if (frames.length > 0) {
		return { ...base, tier: 'vendor', frames: selectFrames(frames), message };
	}

	return {
		...base,
		tier: 'message',
		frames: [],
		message: parameterizeMessage(event.message, contextId),
	};
};
