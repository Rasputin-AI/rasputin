-- migrate:up

CREATE TABLE public.function_metrics_daily (
    LIKE public.function_metrics_1m INCLUDING DEFAULTS INCLUDING CONSTRAINTS,
    first_observed_at timestamptz NOT NULL,
    last_observed_at timestamptz NOT NULL
);

-- Daily rows have their own identity and retain the original metric dimensions.
ALTER TABLE public.function_metrics_daily
    DROP COLUMN id,
    ADD PRIMARY KEY (project_id, environment, function_id, execution_type_id, measurement_format, bucket_start),
    ADD FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    ADD FOREIGN KEY (function_id, project_id) REFERENCES public.functions(id, project_id) ON DELETE CASCADE,
    ADD FOREIGN KEY (execution_type_id, project_id, environment)
        REFERENCES public.execution_types(id, project_id, environment) ON DELETE CASCADE,
    ADD CHECK (bucket_start = date_trunc('day', bucket_start AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'),
    ADD CHECK (first_observed_at >= bucket_start AND last_observed_at < bucket_start + interval '24 hours'
        AND first_observed_at <= last_observed_at);

CREATE INDEX function_metrics_daily_bucket_start_idx ON public.function_metrics_daily (bucket_start);

-- A day becomes readable from daily data only when its replacement commits.
-- Once any raw data is pruned, that day must never be recomputed from partial input.
CREATE TABLE public.function_metrics_rollup_days (
    bucket_start timestamptz PRIMARY KEY,
    rolled_up_at timestamptz NOT NULL DEFAULT now(),
    raw_pruned boolean NOT NULL DEFAULT false,
    CHECK (bucket_start = date_trunc('day', bucket_start AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')
);

-- migrate:down

DROP TABLE public.function_metrics_daily;
DROP TABLE public.function_metrics_rollup_days;
