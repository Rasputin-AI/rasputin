import { GROUPING_REF_REWRITE_REMAINING_MS, GROUPING_REF_TTL_MS } from '../constants';

export const groupingRefExpiry = (now = new Date()): Date =>
	new Date(now.getTime() + GROUPING_REF_TTL_MS);

export const shouldRewriteGroupingRefExpiry = (expiresAt: Date, now = new Date()): boolean =>
	expiresAt.getTime() - now.getTime() < GROUPING_REF_REWRITE_REMAINING_MS;
