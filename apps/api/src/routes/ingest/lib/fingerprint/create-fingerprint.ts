import type { FingerprintIdentity, IngestEvent } from '~core/data-types';
import { hashValue } from '~utils/crypto';
import { createFingerprintIdentity } from './fingerprint-error';

const canonicalize = (id: FingerprintIdentity): string =>
	[
		`v${id.version}`,
		id.tier,
		id.origin,
		id.type,
		id.code ?? '',
		id.frames.join('|'),
		id.message ?? '',
	].join('\n');

export const createFingerprint = (event: IngestEvent, contextId: string) => {
	const identity = createFingerprintIdentity(event, contextId);
	const canonical = canonicalize(identity);

	return {
		fingerprint: `v${identity.version}:${hashValue(canonical, 'sha256').slice(0, 32)}`, // Shortening the fingerprint to 32 characters for storage and readability efficiency
		tier: identity.tier,
		culprit: identity.frames[0] ?? null,
	};
};
