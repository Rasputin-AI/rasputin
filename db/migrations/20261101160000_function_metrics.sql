-- migrate:up

-- Histogram cells, identity_version, and source positions are small integers.
-- Call counts and histogram totals can exceed 2^31, so those stay bigint.

CREATE TYPE public.function_identity_kind AS ENUM (
    'stable',
    'release_scoped'
);

CREATE TYPE public.function_identity_declaration_kind AS ENUM (
    'function',
    'arrow',
    'method',
    'getter',
    'setter',
    'constructor'
);

CREATE TYPE public.function_metrics_measurement_format AS ENUM (
    'timing_full_v1'
);

ALTER TABLE public.execution_types
    ADD CONSTRAINT execution_types_id_project_environment_key
        UNIQUE (id, project_id, environment);

CREATE TABLE public.functions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id text NOT NULL,
    identity_version integer NOT NULL,
    logical_key text NOT NULL,
    release text NOT NULL,
    source_range jsonb,
    implementation_fingerprint text,
    identity_kind public.function_identity_kind NOT NULL,
    descriptor jsonb NOT NULL,
    path text,
    binding_name text,
    declaration_kind public.function_identity_declaration_kind,
    is_static boolean,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT functions_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT functions_project_logical_release_key UNIQUE (project_id, logical_key, release),
    CONSTRAINT functions_id_project_key UNIQUE (id, project_id),
    CONSTRAINT functions_release_format CHECK (release ~ '^[0-9a-f]{7,40}$'),
    CONSTRAINT functions_fingerprint_format CHECK (
        implementation_fingerprint IS NULL
        OR implementation_fingerprint ~ '^fp1_[0-9a-f]{64}$'
    ),
    CONSTRAINT functions_logical_key_format CHECK (logical_key ~ '^[0-9a-f]{64}$'),
    CONSTRAINT functions_identity_version_positive CHECK (identity_version >= 1),
    CONSTRAINT functions_descriptor_kind CHECK (descriptor->>'identity_kind' = identity_kind::text),
    CONSTRAINT functions_descriptor_version CHECK (
        (descriptor->>'identity_version')::integer = identity_version
    ),
    CONSTRAINT functions_stable_fields CHECK (
        (
            identity_kind = 'stable'
            AND path IS NOT NULL
            AND binding_name IS NOT NULL
            AND declaration_kind IS NOT NULL
            AND is_static IS NOT NULL
        )
        OR (
            identity_kind = 'release_scoped'
            AND path IS NULL
            AND binding_name IS NULL
            AND declaration_kind IS NULL
            AND is_static IS NULL
        )
    )
);

-- CHECK cannot contain subqueries; this keeps cell sums and signs in-constraint.
CREATE FUNCTION public.function_metrics_histogram_cells_valid(histogram bigint[], sample_count bigint)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT
        CASE cardinality(histogram)
            WHEN 0 THEN sample_count = 0
            ELSE
                NOT EXISTS (
                    SELECT 1
                    FROM unnest(histogram) AS cell(count)
                    WHERE cell.count < 0
                )
                AND (
                    SELECT COALESCE(SUM(cell.count), 0)
                    FROM unnest(histogram) AS cell(count)
                ) = sample_count
        END;
$$;

CREATE TABLE public.function_metrics_1m (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id text NOT NULL,
    environment public.environment NOT NULL,
    function_id bigint NOT NULL,
    execution_type_id text NOT NULL,
    measurement_format public.function_metrics_measurement_format NOT NULL,
    bucket_start timestamp with time zone NOT NULL,
    started_calls bigint NOT NULL,
    completed_calls bigint NOT NULL,
    failed_calls bigint NOT NULL,
    duration_sample_count bigint NOT NULL,
    duration_sample_sum_us double precision NOT NULL,
    duration_sample_min_us double precision,
    duration_sample_max_us double precision,
    duration_histogram bigint[] NOT NULL,
    invalid_timing_count bigint NOT NULL,
    CONSTRAINT function_metrics_1m_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT function_metrics_1m_function_id_fkey
        FOREIGN KEY (function_id, project_id) REFERENCES public.functions(id, project_id) ON DELETE CASCADE,
    CONSTRAINT function_metrics_1m_execution_type_scoped_fkey
        FOREIGN KEY (execution_type_id, project_id, environment)
            REFERENCES public.execution_types(id, project_id, environment)
            ON DELETE CASCADE,
    CONSTRAINT function_metrics_1m_series_key UNIQUE (
        project_id,
        environment,
        function_id,
        execution_type_id,
        measurement_format,
        bucket_start
    ),
    CONSTRAINT function_metrics_1m_bucket_minute CHECK (
        EXTRACT(SECOND FROM bucket_start) = 0
        AND EXTRACT(MILLISECONDS FROM bucket_start) = 0
    ),
    CONSTRAINT function_metrics_1m_started_nonnegative CHECK (started_calls >= 0),
    CONSTRAINT function_metrics_1m_completed_nonnegative CHECK (completed_calls >= 0),
    CONSTRAINT function_metrics_1m_failed_bound CHECK (failed_calls >= 0 AND failed_calls <= completed_calls),
    CONSTRAINT function_metrics_1m_sample_bound CHECK (
        duration_sample_count >= 0
        AND duration_sample_count <= completed_calls
    ),
    CONSTRAINT function_metrics_1m_invalid_bound CHECK (
        invalid_timing_count >= 0
        AND invalid_timing_count <= completed_calls
    ),
    CONSTRAINT function_metrics_1m_full_timing CHECK (
        duration_sample_count + invalid_timing_count = completed_calls
    ),
    CONSTRAINT function_metrics_1m_histogram_layout CHECK (
        cardinality(duration_histogram) = 0
        OR cardinality(duration_histogram) = 295
    ),
    CONSTRAINT function_metrics_1m_histogram_cells CHECK (
        public.function_metrics_histogram_cells_valid(duration_histogram, duration_sample_count)
    ),
    CONSTRAINT function_metrics_1m_sum_finite CHECK (
        duration_sample_sum_us >= 0
        AND duration_sample_sum_us <> 'NaN'::double precision
        AND duration_sample_sum_us <> 'Infinity'::double precision
        AND duration_sample_sum_us <> '-Infinity'::double precision
    ),
    CONSTRAINT function_metrics_1m_empty_samples CHECK (
        duration_sample_count > 0
        OR (
            duration_sample_sum_us = 0
            AND duration_sample_min_us IS NULL
            AND duration_sample_max_us IS NULL
        )
    ),
    CONSTRAINT function_metrics_1m_sample_bounds CHECK (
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

CREATE TABLE public.metric_batches (
    project_id text NOT NULL,
    producer_id uuid NOT NULL,
    batch_id uuid NOT NULL,
    environment public.environment NOT NULL,
    digest text NOT NULL,
    coverage jsonb NOT NULL,
    received_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT metric_batches_pkey PRIMARY KEY (project_id, producer_id, batch_id),
    CONSTRAINT metric_batches_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT metric_batches_digest_format CHECK (digest ~ '^[0-9a-f]{64}$')
);

CREATE INDEX function_metrics_1m_bucket_start_idx
    ON public.function_metrics_1m (bucket_start);

CREATE INDEX metric_batches_received_at_idx
    ON public.metric_batches (received_at);

CREATE FUNCTION public.merge_function_metrics_histogram(existing_hist bigint[], incoming_hist bigint[])
RETURNS bigint[]
LANGUAGE plpgsql
IMMUTABLE
STRICT
AS $$
DECLARE
    merged bigint[];
    bucket integer;
    total numeric;
BEGIN
    IF cardinality(existing_hist) = 0 THEN
        RETURN incoming_hist;
    END IF;
    IF cardinality(incoming_hist) = 0 THEN
        RETURN existing_hist;
    END IF;
    IF cardinality(existing_hist) <> cardinality(incoming_hist) THEN
        RAISE EXCEPTION 'histogram length mismatch';
    END IF;

    merged := existing_hist;
    FOR bucket IN 1..cardinality(existing_hist) LOOP
        total := existing_hist[bucket]::numeric + incoming_hist[bucket]::numeric;
        IF total > 9223372036854775807 OR total < 0 THEN
            RAISE EXCEPTION 'histogram integer overflow';
        END IF;
        merged[bucket] := total;
    END LOOP;
    RETURN merged;
END;
$$;

CREATE FUNCTION public.merge_function_metrics_min(existing_value double precision, incoming_value double precision)
RETURNS double precision
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE
        WHEN existing_value IS NULL THEN incoming_value
        WHEN incoming_value IS NULL THEN existing_value
        WHEN existing_value <= incoming_value THEN existing_value
        ELSE incoming_value
    END;
$$;

CREATE FUNCTION public.merge_function_metrics_max(existing_value double precision, incoming_value double precision)
RETURNS double precision
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE
        WHEN existing_value IS NULL THEN incoming_value
        WHEN incoming_value IS NULL THEN existing_value
        WHEN existing_value >= incoming_value THEN existing_value
        ELSE incoming_value
    END;
$$;

-- migrate:down

DROP FUNCTION IF EXISTS public.merge_function_metrics_max(double precision, double precision);
DROP FUNCTION IF EXISTS public.merge_function_metrics_min(double precision, double precision);
DROP FUNCTION IF EXISTS public.merge_function_metrics_histogram(bigint[], bigint[]);
DROP TABLE IF EXISTS public.function_metrics_1m;
DROP FUNCTION IF EXISTS public.function_metrics_histogram_cells_valid(bigint[], bigint);
DROP TABLE IF EXISTS public.metric_batches;
DROP TABLE IF EXISTS public.functions;
ALTER TABLE public.execution_types
    DROP CONSTRAINT IF EXISTS execution_types_id_project_environment_key;
DROP TYPE IF EXISTS public.function_metrics_measurement_format;
DROP TYPE IF EXISTS public.function_identity_declaration_kind;
DROP TYPE IF EXISTS public.function_identity_kind;
