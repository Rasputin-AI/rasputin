import type { ErrorOrigin } from '~db/schemas';

export type FingerprintTier = 'in_app' | 'vendor' | 'message';

export type FingerprintIdentity = {
	version: number;
	tier: FingerprintTier;
	origin: ErrorOrigin;
	type: string;
	code: string | null;
	frames: string[]; // normalized, top-N, already selected
	message: string | null; // normalized; null when stack frames contribute
};
