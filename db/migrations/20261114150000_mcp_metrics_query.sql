-- migrate:up

CREATE SCHEMA mcp;

CREATE FUNCTION mcp.accessible_project() RETURNS text
LANGUAGE sql
STABLE
AS $$
    SELECT p.id
    FROM public.project AS p
    WHERE p.id = current_setting('rasputin.mcp_project_id', true)
        AND p.deactivated_at IS NULL
        AND EXISTS (
            SELECT 1
            FROM public.member AS m
            WHERE m."organizationId" = p.organization_id
                AND m."userId" = current_setting('rasputin.mcp_user_id', true)
        );
$$;

REVOKE ALL ON FUNCTION mcp.accessible_project() FROM PUBLIC;

CREATE FUNCTION mcp.percentile_ms(histogram bigint[], percentile integer) RETURNS double precision
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    total bigint;
    target bigint;
    cumulative bigint := 0;
    idx integer;
    bucket integer;
BEGIN
    IF histogram IS NULL OR cardinality(histogram) = 0 THEN
        RETURN NULL;
    END IF;
    IF percentile < 1 OR percentile > 99 THEN
        RAISE EXCEPTION 'percentile must be between 1 and 99';
    END IF;

    SELECT COALESCE(SUM(cell), 0) INTO total FROM unnest(histogram) AS cell;
    IF total = 0 THEN
        RETURN NULL;
    END IF;

    target := (total * percentile + 99) / 100;

    FOR idx IN 1 .. cardinality(histogram) LOOP
        cumulative := cumulative + histogram[idx];
        IF cumulative >= target THEN
            bucket := idx - 1;
            EXIT;
        END IF;
    END LOOP;

    IF bucket IS NULL THEN
        RETURN NULL;
    END IF;
    IF bucket = 0 THEN
        RETURN 0;
    END IF;
    IF bucket = 294 THEN
        bucket := 293;
    END IF;

    RETURN power(2, (bucket - 1)::double precision / 8.0) / 1000.0;
END;
$$;

CREATE AGGREGATE mcp.merge_histogram(bigint[]) (
    SFUNC = public.merge_function_metrics_histogram,
    STYPE = bigint[],
    INITCOND = '{}'
);

CREATE VIEW mcp.execution_types
WITH (security_barrier = true) AS
SELECT
    id,
    project_id,
    environment,
    execution_key,
    kind,
    http_method,
    route,
    name,
    first_seen_at,
    last_seen_at
FROM public.execution_types
WHERE project_id = mcp.accessible_project();

CREATE VIEW mcp.functions
WITH (security_barrier = true) AS
SELECT
    id,
    project_id,
    logical_key,
    identity_kind,
    release,
    display_name,
    display_path,
    path,
    binding_name,
    declaration_kind,
    is_static,
    created_at
FROM public.functions
WHERE project_id = mcp.accessible_project();

CREATE VIEW mcp.execution_metrics_minute
WITH (security_barrier = true) AS
SELECT
    project_id,
    environment,
    release,
    execution_type_id,
    measurement_format,
    bucket_start,
    started_executions,
    completed_executions,
    failed_executions,
    duration_sample_count,
    duration_sample_sum_us,
    duration_sample_min_us,
    duration_sample_max_us,
    duration_histogram,
    invalid_timing_count
FROM public.execution_metrics_1m
WHERE project_id = mcp.accessible_project();

CREATE VIEW mcp.execution_metrics_day
WITH (security_barrier = true) AS
SELECT
    project_id,
    environment,
    release,
    execution_type_id,
    measurement_format,
    bucket_start,
    started_executions,
    completed_executions,
    failed_executions,
    duration_sample_count,
    duration_sample_sum_us,
    duration_sample_min_us,
    duration_sample_max_us,
    duration_histogram,
    invalid_timing_count,
    first_observed_at,
    last_observed_at
FROM public.execution_metrics_daily
WHERE project_id = mcp.accessible_project();

CREATE VIEW mcp.function_metrics_minute
WITH (security_barrier = true) AS
SELECT
    project_id,
    environment,
    function_id,
    execution_type_id,
    measurement_format,
    bucket_start,
    started_calls,
    completed_calls,
    failed_calls,
    duration_sample_count,
    duration_sample_sum_us,
    duration_sample_min_us,
    duration_sample_max_us,
    duration_histogram,
    invalid_timing_count
FROM public.function_metrics_1m
WHERE project_id = mcp.accessible_project();

CREATE VIEW mcp.function_metrics_day
WITH (security_barrier = true) AS
SELECT
    project_id,
    environment,
    function_id,
    execution_type_id,
    measurement_format,
    bucket_start,
    started_calls,
    completed_calls,
    failed_calls,
    duration_sample_count,
    duration_sample_sum_us,
    duration_sample_min_us,
    duration_sample_max_us,
    duration_histogram,
    invalid_timing_count,
    first_observed_at,
    last_observed_at
FROM public.function_metrics_daily
WHERE project_id = mcp.accessible_project();

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rasputin_mcp_reader') THEN
        CREATE ROLE rasputin_mcp_reader NOLOGIN;
    END IF;
END
$$;

REVOKE ALL ON SCHEMA mcp FROM PUBLIC;
GRANT USAGE ON SCHEMA mcp TO rasputin_mcp_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA mcp TO rasputin_mcp_reader;
REVOKE ALL ON FUNCTION mcp.percentile_ms(bigint[], integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION mcp.merge_histogram(bigint[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mcp.percentile_ms(bigint[], integer) TO rasputin_mcp_reader;
GRANT EXECUTE ON FUNCTION public.merge_function_metrics_histogram(bigint[], bigint[]) TO rasputin_mcp_reader;
GRANT EXECUTE ON FUNCTION mcp.merge_histogram(bigint[]) TO rasputin_mcp_reader;
GRANT rasputin_mcp_reader TO CURRENT_USER;

-- migrate:down

DROP SCHEMA IF EXISTS mcp CASCADE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rasputin_mcp_reader') THEN
        EXECUTE format('REVOKE rasputin_mcp_reader FROM %I', current_user);
        DROP ROLE rasputin_mcp_reader;
    END IF;
END
$$;
