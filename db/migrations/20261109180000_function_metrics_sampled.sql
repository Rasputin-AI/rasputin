-- migrate:up

ALTER TABLE public.function_metrics_1m
    DROP CONSTRAINT function_metrics_1m_full_timing;

ALTER TABLE public.function_metrics_daily
    DROP CONSTRAINT function_metrics_1m_full_timing;

ALTER TABLE public.function_metrics_1m
    ADD CONSTRAINT function_metrics_1m_timing_coverage CHECK (
        duration_sample_count + invalid_timing_count <= completed_calls
        AND (
            measurement_format::text <> 'timing_full_v1'
            OR duration_sample_count + invalid_timing_count = completed_calls
        )
    );

ALTER TABLE public.function_metrics_daily
    ADD CONSTRAINT function_metrics_1m_timing_coverage CHECK (
        duration_sample_count + invalid_timing_count <= completed_calls
        AND (
            measurement_format::text <> 'timing_full_v1'
            OR duration_sample_count + invalid_timing_count = completed_calls
        )
    );

ALTER TYPE public.function_metrics_measurement_format ADD VALUE IF NOT EXISTS 'timing_sampled_v1';

-- migrate:down

ALTER TABLE public.function_metrics_1m
    DROP CONSTRAINT IF EXISTS function_metrics_1m_timing_coverage;

ALTER TABLE public.function_metrics_daily
    DROP CONSTRAINT IF EXISTS function_metrics_1m_timing_coverage;

ALTER TABLE public.function_metrics_1m
    ADD CONSTRAINT function_metrics_1m_full_timing CHECK (
        (duration_sample_count + invalid_timing_count) = completed_calls
    );

ALTER TABLE public.function_metrics_daily
    ADD CONSTRAINT function_metrics_1m_full_timing CHECK (
        (duration_sample_count + invalid_timing_count) = completed_calls
    );
