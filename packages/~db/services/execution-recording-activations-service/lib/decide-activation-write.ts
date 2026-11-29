import { MAX_ACTIVATION_DURATION_MS, MIN_ACTIVATION_DURATION_MS } from '~core/constants';

type ActivationWriteDecision =
	| { action: 'reject'; reason: 'expired' | 'invalid' }
	| { action: 'insert'; activatedAt: Date; expiresAt: Date; durationMs: number };

export const decideActivationWrite = (input: {
	now: Date;
	activatedAt: Date;
	expiresAt: Date;
	durationMs: number;
}): ActivationWriteDecision => {
	const durationMs = Math.floor(input.durationMs);
	if (
		!Number.isFinite(durationMs) ||
		durationMs < MIN_ACTIVATION_DURATION_MS ||
		durationMs > MAX_ACTIVATION_DURATION_MS
	) {
		return { action: 'reject', reason: 'invalid' };
	}

	if (!(input.activatedAt instanceof Date) || Number.isNaN(input.activatedAt.getTime())) {
		return { action: 'reject', reason: 'invalid' };
	}

	if (!(input.expiresAt instanceof Date) || Number.isNaN(input.expiresAt.getTime())) {
		return { action: 'reject', reason: 'invalid' };
	}

	const nowMs = input.now.getTime();
	const maxExpiresMs = nowMs + MAX_ACTIVATION_DURATION_MS;

	const expiresAt = new Date(Math.min(input.expiresAt.getTime(), maxExpiresMs));
	if (expiresAt.getTime() <= nowMs) return { action: 'reject', reason: 'expired' };

	return {
		action: 'insert',
		activatedAt: input.activatedAt,
		expiresAt,
		durationMs,
	};
};
