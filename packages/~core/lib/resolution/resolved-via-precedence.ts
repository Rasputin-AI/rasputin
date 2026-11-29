import type { ResolvedVia } from '~db/schemas/schema-primitives';

const PRECEDENCE: Record<ResolvedVia, number> = {
	manual: 0,
	stale: 1,
	silence: 2,
	pr_ref: 3,
	marker: 4,
	ancestry: 5,
};

/** Incoming resolution can replace an existing resolved_via when strictly higher precedence. */
export const resolvedViaStrictlyHigher = (
	current: ResolvedVia | null | undefined,
	incoming: ResolvedVia,
): boolean => {
	if (current === null || current === undefined) return true;
	return PRECEDENCE[incoming] > PRECEDENCE[current];
};
