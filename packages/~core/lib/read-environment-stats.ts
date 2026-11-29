import type { Environment } from '~db/schemas/schema-primitives';
import type { Json } from '~db/types';
import { asCountRecord } from './as-count-record';

type EnvironmentOccurrenceStats = {
	count: number;
	first_seen_at: Date;
	last_seen_at: Date;
	daily_counts: Record<string, number>;
};

export const readEnvironmentStats = (
	json: Json,
	environment: Environment,
): EnvironmentOccurrenceStats | null => {
	if (typeof json !== 'object' || json === null || Array.isArray(json)) return null;
	const raw = json[environment];
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;

	const count = Number(raw.count);
	if (!Number.isFinite(count) || count < 1) return null;

	const firstSeenAt = new Date(String(raw.first_seen_at));
	const lastSeenAt = new Date(String(raw.last_seen_at));
	if (Number.isNaN(firstSeenAt.getTime()) || Number.isNaN(lastSeenAt.getTime())) return null;

	const dailyRaw = raw.daily_counts;
	const dailyCounts = asCountRecord(
		typeof dailyRaw === 'object' && dailyRaw !== null ? dailyRaw : {},
	);

	return {
		count,
		first_seen_at: firstSeenAt,
		last_seen_at: lastSeenAt,
		daily_counts: dailyCounts,
	};
};
