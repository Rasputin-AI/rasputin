-- migrate:up

-- Membership is checked in queryMetricsForUser. Views only pin rows to that project_id.

CREATE OR REPLACE VIEW mcp.execution_types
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
WHERE project_id = current_setting('rasputin.mcp_project_id', true);

CREATE OR REPLACE VIEW mcp.functions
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
WHERE project_id = current_setting('rasputin.mcp_project_id', true);

CREATE OR REPLACE VIEW mcp.execution_metrics_minute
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
WHERE project_id = current_setting('rasputin.mcp_project_id', true);

CREATE OR REPLACE VIEW mcp.execution_metrics_day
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
WHERE project_id = current_setting('rasputin.mcp_project_id', true);

CREATE OR REPLACE VIEW mcp.function_metrics_minute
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
WHERE project_id = current_setting('rasputin.mcp_project_id', true);

CREATE OR REPLACE VIEW mcp.function_metrics_day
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
WHERE project_id = current_setting('rasputin.mcp_project_id', true);

DROP FUNCTION IF EXISTS mcp.accessible_project();

-- migrate:down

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

CREATE OR REPLACE VIEW mcp.execution_types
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

CREATE OR REPLACE VIEW mcp.functions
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

CREATE OR REPLACE VIEW mcp.execution_metrics_minute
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

CREATE OR REPLACE VIEW mcp.execution_metrics_day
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

CREATE OR REPLACE VIEW mcp.function_metrics_minute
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

CREATE OR REPLACE VIEW mcp.function_metrics_day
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
