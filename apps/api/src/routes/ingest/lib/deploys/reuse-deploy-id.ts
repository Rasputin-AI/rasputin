import type { DeployRow } from './read-deploy-state';

const COALESCE_MS = 15 * 60 * 1000;

/** Reuse an existing row when it is tip, or tip flipped recently (rolling drain). */
export const reuseDeployId = (
	forRelease: DeployRow | undefined,
	tip: DeployRow | undefined,
	at: Date,
): string | null => {
	// forRelease implies tip: tip has no time bound, so any release row means a tip exists.
	if (!forRelease || !tip) return null;
	if (forRelease.id === tip.id) return forRelease.id;

	const tipAgeMs = at.getTime() - new Date(tip.first_seen_at).getTime();
	return tipAgeMs <= COALESCE_MS ? forRelease.id : null;
};
