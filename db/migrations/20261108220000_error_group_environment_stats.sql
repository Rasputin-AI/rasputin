-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN environment_stats jsonb DEFAULT '{}'::jsonb NOT NULL;

CREATE INDEX occurrences_error_group_id_environment_idx
    ON public.occurrences USING btree (error_group_id, environment);

UPDATE public.error_groups AS groups
SET environment_stats = jsonb_build_object(
    single.environment,
    jsonb_build_object(
        'count', groups.occurrence_count,
        'first_seen_at', to_jsonb(groups.first_seen_at),
        'last_seen_at', to_jsonb(groups.last_seen_at),
        'daily_counts', groups.daily_counts
    )
)
FROM (
    SELECT error_group_id, MIN(environment::text) AS environment
    FROM public.occurrences
    GROUP BY error_group_id
    HAVING COUNT(DISTINCT environment) = 1
) AS single
WHERE single.error_group_id = groups.id;

WITH env_agg AS (
    SELECT
        error_group_id,
        environment,
        COUNT(*)::bigint AS count,
        MIN(occurred_at) AS first_seen_at,
        MAX(occurred_at) AS last_seen_at
    FROM public.occurrences
    GROUP BY error_group_id, environment
),
env_daily AS (
    SELECT
        error_group_id,
        environment,
        COALESCE(jsonb_object_agg(day, n), '{}'::jsonb) AS daily_counts
    FROM (
        SELECT
            error_group_id,
            environment,
            to_char(occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
            COUNT(*)::int AS n
        FROM public.occurrences
        GROUP BY error_group_id, environment, to_char(occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')
    ) AS days
    GROUP BY error_group_id, environment
),
env_stats AS (
    SELECT
        env_agg.error_group_id,
        jsonb_object_agg(
            env_agg.environment::text,
            jsonb_build_object(
                'count', env_agg.count,
                'first_seen_at', to_jsonb(env_agg.first_seen_at),
                'last_seen_at', to_jsonb(env_agg.last_seen_at),
                'daily_counts', env_daily.daily_counts
            )
        ) AS stats
    FROM env_agg
    INNER JOIN env_daily
        ON env_daily.error_group_id = env_agg.error_group_id
        AND env_daily.environment = env_agg.environment
    GROUP BY env_agg.error_group_id
    HAVING COUNT(*) > 1
)
UPDATE public.error_groups AS groups
SET environment_stats = env_stats.stats
FROM env_stats
WHERE env_stats.error_group_id = groups.id;

-- migrate:down

DROP INDEX IF EXISTS public.occurrences_error_group_id_environment_idx;

ALTER TABLE public.error_groups
    DROP COLUMN environment_stats;
