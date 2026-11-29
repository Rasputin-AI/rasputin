import { type Expression, sql } from 'kysely';
import { TABLES } from '~core/constants';
import type { Environment } from '~db/schemas/schema-primitives';
import type { Json } from '~db/types';

type EnvironmentCountDelta = {
	extra: number;
	minOccurredAt: Date;
	maxOccurredAt: Date;
	dailyDeltas: Map<string, number>;
};

/** Rolling window for daily_counts keys (UTC YYYY-MM-DD). */
export const DAILY_COUNTS_RETENTION_DAYS = 30;
/** Cap distinct release SHAs kept on the hot error_groups row. */
export const COUNTS_BY_RELEASE_MAX_KEYS = 50;

const dailyRef = () => sql<Json>`${sql.ref(`${TABLES.ErrorGroup}.daily_counts`)}`;
const releaseRef = () => sql<Json>`${sql.ref(`${TABLES.ErrorGroup}.counts_by_release`)}`;
const environmentStatsRef = () => sql<Json>`${sql.ref(`${TABLES.ErrorGroup}.environment_stats`)}`;

const bumpDailyOn = (base: Expression<Json>, day: string, delta: number) => sql<Json>`
	jsonb_set(
		${base},
		ARRAY[${day}]::text[],
		to_jsonb(COALESCE((${base}->>${day})::int, 0) + ${delta})
	)
`;

const pruneDailyOn = (base: Expression<Json>) => sql<Json>`
	COALESCE(
		(
			SELECT jsonb_object_agg(e.k, e.v)
			FROM jsonb_each(${base}) AS e(k, v)
			WHERE e.k >= to_char(
				(CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
					- make_interval(days => ${DAILY_COUNTS_RETENTION_DAYS}),
				'YYYY-MM-DD'
			)
		),
		'{}'::jsonb
	)
`;

const bumpReleaseOn = (base: Expression<Json>, release: string, delta: number) => sql<Json>`
	COALESCE(
		(
			SELECT jsonb_object_agg(kept.k, kept.v)
			FROM (
				SELECT jsonb_set(
					${base},
					ARRAY[${release}]::text[],
					to_jsonb(COALESCE((${base}->>${release})::int, 0) + ${delta})
				) AS m
			) bumped
			CROSS JOIN LATERAL (
				SELECT e.k, e.v
				FROM jsonb_each(bumped.m) AS e(k, v)
				WHERE e.k = ${release}
				UNION ALL
				SELECT rest.k, rest.v
				FROM (
					SELECT e.k, e.v
					FROM jsonb_each(bumped.m) AS e(k, v)
					WHERE e.k <> ${release}
					ORDER BY (e.v#>>'{}')::int DESC, e.k
					LIMIT ${COUNTS_BY_RELEASE_MAX_KEYS - 1}
				) rest
			) kept
		),
		'{}'::jsonb
	)
`;

/** Applies multiple day bumps in one expression for a single flush UPDATE. */
export const applyDailyCountDeltas = (deltas: Map<string, number>) => {
	if (deltas.size === 0) return null;

	let base: Expression<Json> = dailyRef();
	for (const [day, n] of deltas) {
		base = bumpDailyOn(base, day, n);
	}
	return pruneDailyOn(base);
};

/** Applies multiple release bumps in one expression for a single flush UPDATE. */
export const applyReleaseCountDeltas = (deltas: Map<string, number>) => {
	if (deltas.size === 0) return null;

	let base: Expression<Json> = releaseRef();
	for (const [release, n] of deltas) {
		base = bumpReleaseOn(base, release, n);
	}
	return base;
};

const upsertEnvironmentStats = (
	base: Expression<Json>,
	environment: Environment,
	delta: EnvironmentCountDelta,
): Expression<Json> => {
	let daily: Expression<Json> = sql<Json>`COALESCE(${base}->${environment}->'daily_counts', '{}'::jsonb)`;
	for (const [day, n] of delta.dailyDeltas) {
		daily = bumpDailyOn(daily, day, n);
	}
	daily = pruneDailyOn(daily);

	return sql<Json>`
		jsonb_set(
			${base},
			ARRAY[${environment}]::text[],
			jsonb_build_object(
				'count', COALESCE((${base}->${environment}->>'count')::bigint, 0) + ${delta.extra},
				'first_seen_at', to_jsonb(LEAST(
					COALESCE((${base}->${environment}->>'first_seen_at')::timestamptz, ${delta.minOccurredAt}),
					${delta.minOccurredAt}
				)),
				'last_seen_at', to_jsonb(GREATEST(
					COALESCE((${base}->${environment}->>'last_seen_at')::timestamptz, ${delta.maxOccurredAt}),
					${delta.maxOccurredAt}
				)),
				'daily_counts', ${daily}
			)
		)
	`;
};

export const applyEnvironmentStatsDeltas = (deltas: Map<Environment, EnvironmentCountDelta>) => {
	if (deltas.size === 0) return null;

	let base: Expression<Json> = environmentStatsRef();
	for (const [environment, delta] of deltas) {
		base = upsertEnvironmentStats(base, environment, delta);
	}
	return base;
};

/**
 * Bump one day key, then drop keys older than the retention window (UTC, vs now).
 */
export const bumpAndPruneDailyCounts = (day: string, delta: number) =>
	applyDailyCountDeltas(new Map([[day, delta]]))!;

/**
 * Bump one release key, always keep that key, fill remaining slots by highest count.
 * Protects a brand-new release (count 1) when the map is already at the cap.
 */
export const bumpAndPruneCountsByRelease = (release: string, delta: number) =>
	applyReleaseCountDeltas(new Map([[release, delta]]))!;
