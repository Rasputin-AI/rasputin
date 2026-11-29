-- migrate:up

CREATE TABLE public.execution_metrics_1m (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id text NOT NULL,
    environment public.environment NOT NULL,
    release text NOT NULL,
    execution_type_id text NOT NULL,
    measurement_format public.function_metrics_measurement_format NOT NULL,
    bucket_start timestamp with time zone NOT NULL,
    started_executions bigint NOT NULL,
    completed_executions bigint NOT NULL,
    failed_executions bigint NOT NULL,
    duration_sample_count bigint NOT NULL,
    duration_sample_sum_us double precision NOT NULL,
    duration_sample_min_us double precision,
    duration_sample_max_us double precision,
    duration_histogram bigint[] NOT NULL,
    invalid_timing_count bigint NOT NULL,
    CONSTRAINT execution_metrics_1m_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT execution_metrics_1m_execution_type_scoped_fkey
        FOREIGN KEY (execution_type_id, project_id, environment)
            REFERENCES public.execution_types(id, project_id, environment)
            ON DELETE CASCADE,
    CONSTRAINT execution_metrics_1m_series_key UNIQUE (
        project_id,
        environment,
        release,
        execution_type_id,
        measurement_format,
        bucket_start
    ),
    CONSTRAINT execution_metrics_1m_release_format CHECK (release ~ '^[0-9a-f]{7,40}$'),
    CONSTRAINT execution_metrics_1m_bucket_minute CHECK (
        EXTRACT(SECOND FROM bucket_start) = 0
        AND EXTRACT(MILLISECONDS FROM bucket_start) = 0
    ),
    CONSTRAINT execution_metrics_1m_started_nonnegative CHECK (started_executions >= 0),
    CONSTRAINT execution_metrics_1m_completed_nonnegative CHECK (completed_executions >= 0),
    CONSTRAINT execution_metrics_1m_failed_bound CHECK (
        failed_executions >= 0 AND failed_executions <= completed_executions
    ),
    CONSTRAINT execution_metrics_1m_sample_bound CHECK (
        duration_sample_count >= 0
        AND duration_sample_count <= completed_executions
    ),
    CONSTRAINT execution_metrics_1m_invalid_bound CHECK (
        invalid_timing_count >= 0
        AND invalid_timing_count <= completed_executions
    ),
    CONSTRAINT execution_metrics_1m_timing_coverage CHECK (
        duration_sample_count + invalid_timing_count <= completed_executions
        AND (
            measurement_format::text <> 'timing_full_v1'
            OR duration_sample_count + invalid_timing_count = completed_executions
        )
    ),
    CONSTRAINT execution_metrics_1m_histogram_layout CHECK (
        cardinality(duration_histogram) = 0
        OR cardinality(duration_histogram) = 295
    ),
    CONSTRAINT execution_metrics_1m_histogram_cells CHECK (
        public.function_metrics_histogram_cells_valid(duration_histogram, duration_sample_count)
    ),
    CONSTRAINT execution_metrics_1m_sum_finite CHECK (
        duration_sample_sum_us >= 0
        AND duration_sample_sum_us <> 'NaN'::double precision
        AND duration_sample_sum_us <> 'Infinity'::double precision
        AND duration_sample_sum_us <> '-Infinity'::double precision
    ),
    CONSTRAINT execution_metrics_1m_empty_samples CHECK (
        duration_sample_count > 0
        OR (
            duration_sample_sum_us = 0
            AND duration_sample_min_us IS NULL
            AND duration_sample_max_us IS NULL
        )
    ),
    CONSTRAINT execution_metrics_1m_sample_bounds CHECK (
        duration_sample_count = 0
        OR (
            duration_sample_min_us IS NOT NULL
            AND duration_sample_max_us IS NOT NULL
            AND duration_sample_min_us <= duration_sample_max_us
            AND duration_sample_sum_us >= duration_sample_min_us
            AND duration_sample_min_us >= 0
            AND duration_sample_max_us <> 'NaN'::double precision
            AND duration_sample_max_us <> 'Infinity'::double precision
            AND duration_sample_max_us <> '-Infinity'::double precision
            AND duration_sample_min_us <> 'NaN'::double precision
            AND duration_sample_min_us <> 'Infinity'::double precision
            AND duration_sample_min_us <> '-Infinity'::double precision
        )
    )
);

CREATE TABLE public.execution_metrics_daily (
    LIKE public.execution_metrics_1m INCLUDING DEFAULTS INCLUDING CONSTRAINTS,
    first_observed_at timestamptz NOT NULL,
    last_observed_at timestamptz NOT NULL
);

ALTER TABLE public.execution_metrics_daily
    DROP COLUMN id,
    ADD PRIMARY KEY (
        project_id,
        environment,
        release,
        execution_type_id,
        measurement_format,
        bucket_start
    ),
    ADD FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    ADD FOREIGN KEY (execution_type_id, project_id, environment)
        REFERENCES public.execution_types(id, project_id, environment) ON DELETE CASCADE,
    ADD CHECK (bucket_start = date_trunc('day', bucket_start AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'),
    ADD CHECK (
        first_observed_at >= bucket_start
        AND last_observed_at < bucket_start + interval '24 hours'
        AND first_observed_at <= last_observed_at
    );

CREATE TABLE public.execution_metrics_rollup_days (
    bucket_start timestamptz PRIMARY KEY,
    rolled_up_at timestamptz NOT NULL DEFAULT now(),
    raw_pruned boolean NOT NULL DEFAULT false,
    CHECK (bucket_start = date_trunc('day', bucket_start AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')
);

CREATE INDEX execution_metrics_1m_bucket_start_idx
    ON public.execution_metrics_1m (bucket_start);
CREATE INDEX execution_metrics_daily_bucket_start_idx
    ON public.execution_metrics_daily (bucket_start);

-- migrate:down

DROP TABLE IF EXISTS public.execution_metrics_rollup_days;
DROP TABLE IF EXISTS public.execution_metrics_daily;
DROP TABLE IF EXISTS public.execution_metrics_1m;
