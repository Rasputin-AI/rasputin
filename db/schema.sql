\restrict dbmate

-- Dumped from database version 18.7 (3190d2f)
-- Dumped by pg_dump version 18.3

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: mcp; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA mcp;


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: vector; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;


--
-- Name: EXTENSION vector; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION vector IS 'vector data type and ivfflat and hnsw access methods';


--
-- Name: alert_message_kind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.alert_message_kind AS ENUM (
    'error_alert',
    'investigation_result'
);


--
-- Name: alert_message_provider; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.alert_message_provider AS ENUM (
    'discord',
    'slack'
);


--
-- Name: conversation_message_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.conversation_message_role AS ENUM (
    'user',
    'assistant',
    'system'
);


--
-- Name: conversation_message_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.conversation_message_status AS ENUM (
    'pending',
    'running',
    'completed',
    'failed',
    'cancelled'
);


--
-- Name: conversation_sender_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.conversation_sender_type AS ENUM (
    'user',
    'agent',
    'system'
);


--
-- Name: conversation_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.conversation_status AS ENUM (
    'open',
    'closed'
);


--
-- Name: environment; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.environment AS ENUM (
    'local',
    'staging',
    'production'
);


--
-- Name: error_group_classification; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.error_group_classification AS ENUM (
    'valid',
    'noise'
);


--
-- Name: error_group_event_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.error_group_event_type AS ENUM (
    'triaged',
    'resolved',
    'reopened',
    'fix_deployed'
);


--
-- Name: error_group_severity; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.error_group_severity AS ENUM (
    'critical',
    'normal',
    'low'
);


--
-- Name: error_origin; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.error_origin AS ENUM (
    'server',
    'client'
);


--
-- Name: frame_resolution; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.frame_resolution AS ENUM (
    'exact',
    'none',
    'partial'
);


--
-- Name: function_identity_declaration_kind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.function_identity_declaration_kind AS ENUM (
    'function',
    'arrow',
    'method',
    'getter',
    'setter',
    'constructor'
);


--
-- Name: function_identity_kind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.function_identity_kind AS ENUM (
    'stable',
    'release_scoped'
);


--
-- Name: function_metrics_measurement_format; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.function_metrics_measurement_format AS ENUM (
    'timing_full_v1',
    'timing_sampled_v1'
);


--
-- Name: investigation_confidence; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.investigation_confidence AS ENUM (
    'high',
    'medium',
    'low'
);


--
-- Name: investigation_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.investigation_status AS ENUM (
    'pending',
    'running',
    'completed',
    'failed'
);


--
-- Name: investigation_trigger; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.investigation_trigger AS ENUM (
    'new_fingerprint',
    'regression'
);


--
-- Name: mcp_feedback_kind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.mcp_feedback_kind AS ENUM (
    'wrong_tool',
    'new_tool',
    'other'
);


--
-- Name: occurrence_sample_reason; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.occurrence_sample_reason AS ENUM (
    'first_n',
    'dimension_change',
    'regression'
);


--
-- Name: organization_credit_ledger_bucket; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.organization_credit_ledger_bucket AS ENUM (
    'included',
    'purchased'
);


--
-- Name: organization_credit_ledger_kind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.organization_credit_ledger_kind AS ENUM (
    'included_grant',
    'included_expire',
    'purchase',
    'debit',
    'hold',
    'hold_release',
    'refund'
);


--
-- Name: organization_credit_ledger_source; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.organization_credit_ledger_source AS ENUM (
    'period',
    'topup',
    'llm',
    'sandbox',
    'hold'
);


--
-- Name: organization_llm_usage_kind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.organization_llm_usage_kind AS ENUM (
    'triage',
    'investigation',
    'ingest_redaction',
    'ingest_embedding',
    'ingest_grouping',
    'conversation'
);


--
-- Name: pending_resolution_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.pending_resolution_type AS ENUM (
    'commit',
    'next_deploy'
);


--
-- Name: project_integration_kind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.project_integration_kind AS ENUM (
    'github',
    'slack',
    'discord'
);


--
-- Name: remediation_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.remediation_type AS ENUM (
    'code_fix',
    'operational',
    'external',
    'transient'
);


--
-- Name: resolution_state; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.resolution_state AS ENUM (
    'open',
    'ignored',
    'resolved'
);


--
-- Name: resolved_via; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.resolved_via AS ENUM (
    'ancestry',
    'marker',
    'pr_ref',
    'silence',
    'manual',
    'stale'
);


--
-- Name: percentile_ms(bigint[], integer); Type: FUNCTION; Schema: mcp; Owner: -
--

CREATE FUNCTION mcp.percentile_ms(histogram bigint[], percentile integer) RETURNS double precision
    LANGUAGE plpgsql IMMUTABLE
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


--
-- Name: delete_project_investigations_before_conversations(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_project_investigations_before_conversations() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO '$user', 'public'
    AS $$
BEGIN
    DELETE FROM public.investigations WHERE project_id = OLD.id;
    DELETE FROM public.conversations WHERE project_id = OLD.id;
    RETURN OLD;
END;
$$;


--
-- Name: enqueue_sandbox_cleanup_on_conversation_delete(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.enqueue_sandbox_cleanup_on_conversation_delete() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO '$user', 'public'
    AS $$
BEGIN
    IF OLD.boxd_machine_id IS NOT NULL THEN
        INSERT INTO public.organization_sandbox_cleanup (boxd_machine_id, organization_id)
        VALUES (OLD.boxd_machine_id, OLD.organization_id)
        ON CONFLICT (boxd_machine_id) DO NOTHING;
    END IF;
    RETURN OLD;
END;
$$;


--
-- Name: function_metrics_histogram_cells_valid(bigint[], bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.function_metrics_histogram_cells_valid(histogram bigint[], sample_count bigint) RETURNS boolean
    LANGUAGE sql IMMUTABLE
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


--
-- Name: merge_function_metrics_histogram(bigint[], bigint[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.merge_function_metrics_histogram(existing_hist bigint[], incoming_hist bigint[]) RETURNS bigint[]
    LANGUAGE plpgsql IMMUTABLE STRICT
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


--
-- Name: merge_function_metrics_max(double precision, double precision); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.merge_function_metrics_max(existing_value double precision, incoming_value double precision) RETURNS double precision
    LANGUAGE sql IMMUTABLE
    AS $$
    SELECT CASE
        WHEN existing_value IS NULL THEN incoming_value
        WHEN incoming_value IS NULL THEN existing_value
        WHEN existing_value >= incoming_value THEN existing_value
        ELSE incoming_value
    END;
$$;


--
-- Name: merge_function_metrics_min(double precision, double precision); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.merge_function_metrics_min(existing_value double precision, incoming_value double precision) RETURNS double precision
    LANGUAGE sql IMMUTABLE
    AS $$
    SELECT CASE
        WHEN existing_value IS NULL THEN incoming_value
        WHEN incoming_value IS NULL THEN existing_value
        WHEN existing_value <= incoming_value THEN existing_value
        ELSE incoming_value
    END;
$$;


--
-- Name: record_organization_plan_transition(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.record_organization_plan_transition() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.plan IS DISTINCT FROM OLD.plan
        AND NEW."periodStart" IS NOT NULL
        AND NEW."periodEnd" IS NOT NULL
        AND NEW."referenceId" IS NOT NULL
        AND NEW."periodStart" IS NOT DISTINCT FROM OLD."periodStart"
    THEN
        INSERT INTO public.organization_plan_transition (
            organization_id,
            subscription_id,
            from_plan,
            to_plan,
            period_start,
            period_end
        ) VALUES (
            NEW."referenceId",
            NEW.id,
            OLD.plan,
            NEW.plan,
            NEW."periodStart",
            NEW."periodEnd"
        )
        ON CONFLICT (organization_id, period_start, from_plan, to_plan) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;


--
-- Name: merge_histogram(bigint[]); Type: AGGREGATE; Schema: mcp; Owner: -
--

CREATE AGGREGATE mcp.merge_histogram(bigint[]) (
    SFUNC = public.merge_function_metrics_histogram,
    STYPE = bigint[],
    INITCOND = '{}'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: execution_metrics_daily; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.execution_metrics_daily (
    project_id text CONSTRAINT execution_metrics_1m_project_id_not_null NOT NULL,
    environment public.environment CONSTRAINT execution_metrics_1m_environment_not_null NOT NULL,
    release text CONSTRAINT execution_metrics_1m_release_not_null NOT NULL,
    execution_type_id text CONSTRAINT execution_metrics_1m_execution_type_id_not_null NOT NULL,
    measurement_format public.function_metrics_measurement_format CONSTRAINT execution_metrics_1m_measurement_format_not_null NOT NULL,
    bucket_start timestamp with time zone CONSTRAINT execution_metrics_1m_bucket_start_not_null NOT NULL,
    started_executions bigint CONSTRAINT execution_metrics_1m_started_executions_not_null NOT NULL,
    completed_executions bigint CONSTRAINT execution_metrics_1m_completed_executions_not_null NOT NULL,
    failed_executions bigint CONSTRAINT execution_metrics_1m_failed_executions_not_null NOT NULL,
    duration_sample_count bigint CONSTRAINT execution_metrics_1m_duration_sample_count_not_null NOT NULL,
    duration_sample_sum_us double precision CONSTRAINT execution_metrics_1m_duration_sample_sum_us_not_null NOT NULL,
    duration_sample_min_us double precision,
    duration_sample_max_us double precision,
    duration_histogram bigint[] CONSTRAINT execution_metrics_1m_duration_histogram_not_null NOT NULL,
    invalid_timing_count bigint CONSTRAINT execution_metrics_1m_invalid_timing_count_not_null NOT NULL,
    first_observed_at timestamp with time zone NOT NULL,
    last_observed_at timestamp with time zone NOT NULL,
    CONSTRAINT execution_metrics_1m_bucket_minute CHECK (((EXTRACT(second FROM bucket_start) = (0)::numeric) AND (EXTRACT(milliseconds FROM bucket_start) = (0)::numeric))),
    CONSTRAINT execution_metrics_1m_completed_nonnegative CHECK ((completed_executions >= 0)),
    CONSTRAINT execution_metrics_1m_empty_samples CHECK (((duration_sample_count > 0) OR ((duration_sample_sum_us = (0)::double precision) AND (duration_sample_min_us IS NULL) AND (duration_sample_max_us IS NULL)))),
    CONSTRAINT execution_metrics_1m_failed_bound CHECK (((failed_executions >= 0) AND (failed_executions <= completed_executions))),
    CONSTRAINT execution_metrics_1m_histogram_cells CHECK (public.function_metrics_histogram_cells_valid(duration_histogram, duration_sample_count)),
    CONSTRAINT execution_metrics_1m_histogram_layout CHECK (((cardinality(duration_histogram) = 0) OR (cardinality(duration_histogram) = 295))),
    CONSTRAINT execution_metrics_1m_invalid_bound CHECK (((invalid_timing_count >= 0) AND (invalid_timing_count <= completed_executions))),
    CONSTRAINT execution_metrics_1m_release_format CHECK ((release ~ '^[0-9a-f]{7,40}$'::text)),
    CONSTRAINT execution_metrics_1m_sample_bound CHECK (((duration_sample_count >= 0) AND (duration_sample_count <= completed_executions))),
    CONSTRAINT execution_metrics_1m_sample_bounds CHECK (((duration_sample_count = 0) OR ((duration_sample_min_us IS NOT NULL) AND (duration_sample_max_us IS NOT NULL) AND (duration_sample_min_us <= duration_sample_max_us) AND (duration_sample_sum_us >= duration_sample_min_us) AND (duration_sample_min_us >= (0)::double precision) AND (duration_sample_max_us <> 'NaN'::double precision) AND (duration_sample_max_us <> 'Infinity'::double precision) AND (duration_sample_max_us <> '-Infinity'::double precision) AND (duration_sample_min_us <> 'NaN'::double precision) AND (duration_sample_min_us <> 'Infinity'::double precision) AND (duration_sample_min_us <> '-Infinity'::double precision)))),
    CONSTRAINT execution_metrics_1m_started_nonnegative CHECK ((started_executions >= 0)),
    CONSTRAINT execution_metrics_1m_sum_finite CHECK (((duration_sample_sum_us >= (0)::double precision) AND (duration_sample_sum_us <> 'NaN'::double precision) AND (duration_sample_sum_us <> 'Infinity'::double precision) AND (duration_sample_sum_us <> '-Infinity'::double precision))),
    CONSTRAINT execution_metrics_1m_timing_coverage CHECK ((((duration_sample_count + invalid_timing_count) <= completed_executions) AND (((measurement_format)::text <> 'timing_full_v1'::text) OR ((duration_sample_count + invalid_timing_count) = completed_executions)))),
    CONSTRAINT execution_metrics_daily_bucket_start_check CHECK ((bucket_start = (date_trunc('day'::text, (bucket_start AT TIME ZONE 'UTC'::text)) AT TIME ZONE 'UTC'::text))),
    CONSTRAINT execution_metrics_daily_check CHECK (((first_observed_at >= bucket_start) AND (last_observed_at < (bucket_start + '24:00:00'::interval)) AND (first_observed_at <= last_observed_at)))
);


--
-- Name: execution_metrics_day; Type: VIEW; Schema: mcp; Owner: -
--

CREATE VIEW mcp.execution_metrics_day WITH (security_barrier='true') AS
 SELECT project_id,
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
  WHERE (project_id = current_setting('rasputin.mcp_project_id'::text, true));


--
-- Name: execution_metrics_1m; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.execution_metrics_1m (
    id bigint NOT NULL,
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
    CONSTRAINT execution_metrics_1m_bucket_minute CHECK (((EXTRACT(second FROM bucket_start) = (0)::numeric) AND (EXTRACT(milliseconds FROM bucket_start) = (0)::numeric))),
    CONSTRAINT execution_metrics_1m_completed_nonnegative CHECK ((completed_executions >= 0)),
    CONSTRAINT execution_metrics_1m_empty_samples CHECK (((duration_sample_count > 0) OR ((duration_sample_sum_us = (0)::double precision) AND (duration_sample_min_us IS NULL) AND (duration_sample_max_us IS NULL)))),
    CONSTRAINT execution_metrics_1m_failed_bound CHECK (((failed_executions >= 0) AND (failed_executions <= completed_executions))),
    CONSTRAINT execution_metrics_1m_histogram_cells CHECK (public.function_metrics_histogram_cells_valid(duration_histogram, duration_sample_count)),
    CONSTRAINT execution_metrics_1m_histogram_layout CHECK (((cardinality(duration_histogram) = 0) OR (cardinality(duration_histogram) = 295))),
    CONSTRAINT execution_metrics_1m_invalid_bound CHECK (((invalid_timing_count >= 0) AND (invalid_timing_count <= completed_executions))),
    CONSTRAINT execution_metrics_1m_release_format CHECK ((release ~ '^[0-9a-f]{7,40}$'::text)),
    CONSTRAINT execution_metrics_1m_sample_bound CHECK (((duration_sample_count >= 0) AND (duration_sample_count <= completed_executions))),
    CONSTRAINT execution_metrics_1m_sample_bounds CHECK (((duration_sample_count = 0) OR ((duration_sample_min_us IS NOT NULL) AND (duration_sample_max_us IS NOT NULL) AND (duration_sample_min_us <= duration_sample_max_us) AND (duration_sample_sum_us >= duration_sample_min_us) AND (duration_sample_min_us >= (0)::double precision) AND (duration_sample_max_us <> 'NaN'::double precision) AND (duration_sample_max_us <> 'Infinity'::double precision) AND (duration_sample_max_us <> '-Infinity'::double precision) AND (duration_sample_min_us <> 'NaN'::double precision) AND (duration_sample_min_us <> 'Infinity'::double precision) AND (duration_sample_min_us <> '-Infinity'::double precision)))),
    CONSTRAINT execution_metrics_1m_started_nonnegative CHECK ((started_executions >= 0)),
    CONSTRAINT execution_metrics_1m_sum_finite CHECK (((duration_sample_sum_us >= (0)::double precision) AND (duration_sample_sum_us <> 'NaN'::double precision) AND (duration_sample_sum_us <> 'Infinity'::double precision) AND (duration_sample_sum_us <> '-Infinity'::double precision))),
    CONSTRAINT execution_metrics_1m_timing_coverage CHECK ((((duration_sample_count + invalid_timing_count) <= completed_executions) AND (((measurement_format)::text <> 'timing_full_v1'::text) OR ((duration_sample_count + invalid_timing_count) = completed_executions))))
);


--
-- Name: execution_metrics_minute; Type: VIEW; Schema: mcp; Owner: -
--

CREATE VIEW mcp.execution_metrics_minute WITH (security_barrier='true') AS
 SELECT project_id,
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
  WHERE (project_id = current_setting('rasputin.mcp_project_id'::text, true));


--
-- Name: execution_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.execution_types (
    project_id text NOT NULL,
    environment public.environment NOT NULL,
    execution_key text NOT NULL,
    organization_id text NOT NULL,
    kind text NOT NULL,
    http_method text,
    route text,
    name text,
    first_seen_at timestamp with time zone,
    last_seen_at timestamp with time zone,
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    CONSTRAINT execution_types_execution_key_length CHECK (((char_length(execution_key) >= 1) AND (char_length(execution_key) <= 256)))
);


--
-- Name: execution_types; Type: VIEW; Schema: mcp; Owner: -
--

CREATE VIEW mcp.execution_types WITH (security_barrier='true') AS
 SELECT id,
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
  WHERE (project_id = current_setting('rasputin.mcp_project_id'::text, true));


--
-- Name: function_metrics_daily; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.function_metrics_daily (
    project_id text CONSTRAINT function_metrics_1m_project_id_not_null NOT NULL,
    environment public.environment CONSTRAINT function_metrics_1m_environment_not_null NOT NULL,
    function_id bigint CONSTRAINT function_metrics_1m_function_id_not_null NOT NULL,
    execution_type_id text CONSTRAINT function_metrics_1m_execution_type_id_not_null NOT NULL,
    measurement_format public.function_metrics_measurement_format CONSTRAINT function_metrics_1m_measurement_format_not_null NOT NULL,
    bucket_start timestamp with time zone CONSTRAINT function_metrics_1m_bucket_start_not_null NOT NULL,
    started_calls bigint CONSTRAINT function_metrics_1m_started_calls_not_null NOT NULL,
    completed_calls bigint CONSTRAINT function_metrics_1m_completed_calls_not_null NOT NULL,
    failed_calls bigint CONSTRAINT function_metrics_1m_failed_calls_not_null NOT NULL,
    duration_sample_count bigint CONSTRAINT function_metrics_1m_duration_sample_count_not_null NOT NULL,
    duration_sample_sum_us double precision CONSTRAINT function_metrics_1m_duration_sample_sum_us_not_null NOT NULL,
    duration_sample_min_us double precision,
    duration_sample_max_us double precision,
    duration_histogram bigint[] CONSTRAINT function_metrics_1m_duration_histogram_not_null NOT NULL,
    invalid_timing_count bigint CONSTRAINT function_metrics_1m_invalid_timing_count_not_null NOT NULL,
    first_observed_at timestamp with time zone NOT NULL,
    last_observed_at timestamp with time zone NOT NULL,
    CONSTRAINT function_metrics_1m_bucket_minute CHECK (((EXTRACT(second FROM bucket_start) = (0)::numeric) AND (EXTRACT(milliseconds FROM bucket_start) = (0)::numeric))),
    CONSTRAINT function_metrics_1m_completed_nonnegative CHECK ((completed_calls >= 0)),
    CONSTRAINT function_metrics_1m_empty_samples CHECK (((duration_sample_count > 0) OR ((duration_sample_sum_us = (0)::double precision) AND (duration_sample_min_us IS NULL) AND (duration_sample_max_us IS NULL)))),
    CONSTRAINT function_metrics_1m_failed_bound CHECK (((failed_calls >= 0) AND (failed_calls <= completed_calls))),
    CONSTRAINT function_metrics_1m_histogram_cells CHECK (public.function_metrics_histogram_cells_valid(duration_histogram, duration_sample_count)),
    CONSTRAINT function_metrics_1m_histogram_layout CHECK (((cardinality(duration_histogram) = 0) OR (cardinality(duration_histogram) = 295))),
    CONSTRAINT function_metrics_1m_invalid_bound CHECK (((invalid_timing_count >= 0) AND (invalid_timing_count <= completed_calls))),
    CONSTRAINT function_metrics_1m_sample_bound CHECK (((duration_sample_count >= 0) AND (duration_sample_count <= completed_calls))),
    CONSTRAINT function_metrics_1m_sample_bounds CHECK (((duration_sample_count = 0) OR ((duration_sample_min_us IS NOT NULL) AND (duration_sample_max_us IS NOT NULL) AND (duration_sample_min_us <= duration_sample_max_us) AND (duration_sample_sum_us >= duration_sample_min_us) AND (duration_sample_min_us >= (0)::double precision) AND (duration_sample_max_us <> 'NaN'::double precision) AND (duration_sample_max_us <> 'Infinity'::double precision) AND (duration_sample_max_us <> '-Infinity'::double precision) AND (duration_sample_min_us <> 'NaN'::double precision) AND (duration_sample_min_us <> 'Infinity'::double precision) AND (duration_sample_min_us <> '-Infinity'::double precision)))),
    CONSTRAINT function_metrics_1m_started_nonnegative CHECK ((started_calls >= 0)),
    CONSTRAINT function_metrics_1m_sum_finite CHECK (((duration_sample_sum_us >= (0)::double precision) AND (duration_sample_sum_us <> 'NaN'::double precision) AND (duration_sample_sum_us <> 'Infinity'::double precision) AND (duration_sample_sum_us <> '-Infinity'::double precision))),
    CONSTRAINT function_metrics_1m_timing_coverage CHECK ((((duration_sample_count + invalid_timing_count) <= completed_calls) AND (((measurement_format)::text <> 'timing_full_v1'::text) OR ((duration_sample_count + invalid_timing_count) = completed_calls)))),
    CONSTRAINT function_metrics_daily_bucket_start_check CHECK ((bucket_start = (date_trunc('day'::text, (bucket_start AT TIME ZONE 'UTC'::text)) AT TIME ZONE 'UTC'::text))),
    CONSTRAINT function_metrics_daily_check CHECK (((first_observed_at >= bucket_start) AND (last_observed_at < (bucket_start + '24:00:00'::interval)) AND (first_observed_at <= last_observed_at)))
);


--
-- Name: function_metrics_day; Type: VIEW; Schema: mcp; Owner: -
--

CREATE VIEW mcp.function_metrics_day WITH (security_barrier='true') AS
 SELECT project_id,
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
  WHERE (project_id = current_setting('rasputin.mcp_project_id'::text, true));


--
-- Name: function_metrics_1m; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.function_metrics_1m (
    id bigint NOT NULL,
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
    CONSTRAINT function_metrics_1m_bucket_minute CHECK (((EXTRACT(second FROM bucket_start) = (0)::numeric) AND (EXTRACT(milliseconds FROM bucket_start) = (0)::numeric))),
    CONSTRAINT function_metrics_1m_completed_nonnegative CHECK ((completed_calls >= 0)),
    CONSTRAINT function_metrics_1m_empty_samples CHECK (((duration_sample_count > 0) OR ((duration_sample_sum_us = (0)::double precision) AND (duration_sample_min_us IS NULL) AND (duration_sample_max_us IS NULL)))),
    CONSTRAINT function_metrics_1m_failed_bound CHECK (((failed_calls >= 0) AND (failed_calls <= completed_calls))),
    CONSTRAINT function_metrics_1m_histogram_cells CHECK (public.function_metrics_histogram_cells_valid(duration_histogram, duration_sample_count)),
    CONSTRAINT function_metrics_1m_histogram_layout CHECK (((cardinality(duration_histogram) = 0) OR (cardinality(duration_histogram) = 295))),
    CONSTRAINT function_metrics_1m_invalid_bound CHECK (((invalid_timing_count >= 0) AND (invalid_timing_count <= completed_calls))),
    CONSTRAINT function_metrics_1m_sample_bound CHECK (((duration_sample_count >= 0) AND (duration_sample_count <= completed_calls))),
    CONSTRAINT function_metrics_1m_sample_bounds CHECK (((duration_sample_count = 0) OR ((duration_sample_min_us IS NOT NULL) AND (duration_sample_max_us IS NOT NULL) AND (duration_sample_min_us <= duration_sample_max_us) AND (duration_sample_sum_us >= duration_sample_min_us) AND (duration_sample_min_us >= (0)::double precision) AND (duration_sample_max_us <> 'NaN'::double precision) AND (duration_sample_max_us <> 'Infinity'::double precision) AND (duration_sample_max_us <> '-Infinity'::double precision) AND (duration_sample_min_us <> 'NaN'::double precision) AND (duration_sample_min_us <> 'Infinity'::double precision) AND (duration_sample_min_us <> '-Infinity'::double precision)))),
    CONSTRAINT function_metrics_1m_started_nonnegative CHECK ((started_calls >= 0)),
    CONSTRAINT function_metrics_1m_sum_finite CHECK (((duration_sample_sum_us >= (0)::double precision) AND (duration_sample_sum_us <> 'NaN'::double precision) AND (duration_sample_sum_us <> 'Infinity'::double precision) AND (duration_sample_sum_us <> '-Infinity'::double precision))),
    CONSTRAINT function_metrics_1m_timing_coverage CHECK ((((duration_sample_count + invalid_timing_count) <= completed_calls) AND (((measurement_format)::text <> 'timing_full_v1'::text) OR ((duration_sample_count + invalid_timing_count) = completed_calls))))
);


--
-- Name: function_metrics_minute; Type: VIEW; Schema: mcp; Owner: -
--

CREATE VIEW mcp.function_metrics_minute WITH (security_barrier='true') AS
 SELECT project_id,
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
  WHERE (project_id = current_setting('rasputin.mcp_project_id'::text, true));


--
-- Name: functions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.functions (
    id bigint NOT NULL,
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
    display_name text,
    display_path text,
    CONSTRAINT functions_descriptor_kind CHECK (((descriptor ->> 'identity_kind'::text) = (identity_kind)::text)),
    CONSTRAINT functions_descriptor_version CHECK ((((descriptor ->> 'identity_version'::text))::integer = identity_version)),
    CONSTRAINT functions_fingerprint_format CHECK (((implementation_fingerprint IS NULL) OR (implementation_fingerprint ~ '^fp1_[0-9a-f]{64}$'::text))),
    CONSTRAINT functions_identity_version_positive CHECK ((identity_version >= 1)),
    CONSTRAINT functions_logical_key_format CHECK ((logical_key ~ '^[0-9a-f]{64}$'::text)),
    CONSTRAINT functions_release_format CHECK ((release ~ '^[0-9a-f]{7,40}$'::text)),
    CONSTRAINT functions_stable_fields CHECK ((((identity_kind = 'stable'::public.function_identity_kind) AND (path IS NOT NULL) AND (binding_name IS NOT NULL) AND (declaration_kind IS NOT NULL) AND (is_static IS NOT NULL)) OR ((identity_kind = 'release_scoped'::public.function_identity_kind) AND (path IS NULL) AND (binding_name IS NULL) AND (declaration_kind IS NULL) AND (is_static IS NULL))))
);


--
-- Name: functions; Type: VIEW; Schema: mcp; Owner: -
--

CREATE VIEW mcp.functions WITH (security_barrier='true') AS
 SELECT id,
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
  WHERE (project_id = current_setting('rasputin.mcp_project_id'::text, true));


--
-- Name: account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account (
    id text NOT NULL,
    "accountId" text NOT NULL,
    "providerId" text NOT NULL,
    "userId" text NOT NULL,
    "accessToken" text,
    "refreshToken" text,
    "idToken" text,
    "accessTokenExpiresAt" timestamp with time zone,
    "refreshTokenExpiresAt" timestamp with time zone,
    scope text,
    password text,
    "createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


--
-- Name: alert_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alert_messages (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    provider public.alert_message_provider NOT NULL,
    kind public.alert_message_kind NOT NULL,
    error_group_id text NOT NULL,
    investigation_id text,
    channel_id text NOT NULL,
    message_id text NOT NULL,
    parent_message_id text,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT alert_messages_investigation_result_chk CHECK (((kind <> 'investigation_result'::public.alert_message_kind) OR (investigation_id IS NOT NULL)))
);


--
-- Name: code_snippets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.code_snippets (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    path text NOT NULL,
    target_line integer NOT NULL,
    start_line integer NOT NULL,
    end_line integer NOT NULL,
    content text,
    fetched_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: conversation_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conversation_messages (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    conversation_id text NOT NULL,
    "position" bigint NOT NULL,
    reply_to_message_id text,
    role public.conversation_message_role NOT NULL,
    sender_type public.conversation_sender_type NOT NULL,
    sender_user_id text,
    sender_agent_key text,
    status public.conversation_message_status DEFAULT 'pending'::public.conversation_message_status NOT NULL,
    content jsonb DEFAULT '{"parts": [], "version": 1}'::jsonb NOT NULL,
    source_message_ids text[] DEFAULT '{}'::text[] NOT NULL,
    model_id text,
    error jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    CONSTRAINT conversation_messages_check CHECK (((reply_to_message_id IS NULL) OR (reply_to_message_id <> id))),
    CONSTRAINT conversation_messages_check1 CHECK (((sender_type = 'user'::public.conversation_sender_type) OR (sender_user_id IS NULL))),
    CONSTRAINT conversation_messages_check2 CHECK ((((sender_type = 'agent'::public.conversation_sender_type) AND (sender_agent_key IS NOT NULL) AND (length(sender_agent_key) > 0)) OR ((sender_type <> 'agent'::public.conversation_sender_type) AND (sender_agent_key IS NULL)))),
    CONSTRAINT conversation_messages_content_check CHECK (((jsonb_typeof(content) = 'object'::text) AND (content ?& ARRAY['version'::text, 'parts'::text]) AND (jsonb_typeof((content -> 'version'::text)) = 'number'::text) AND (jsonb_typeof((content -> 'parts'::text)) = 'array'::text))),
    CONSTRAINT conversation_messages_error_check CHECK (((error IS NULL) OR (jsonb_typeof(error) = 'object'::text)))
);


--
-- Name: conversation_messages_position_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.conversation_messages ALTER COLUMN "position" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.conversation_messages_position_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: conversation_revisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conversation_revisions (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    conversation_id text NOT NULL,
    message_id text NOT NULL,
    "position" bigint NOT NULL,
    content jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    kind text NOT NULL,
    CONSTRAINT conversation_revisions_content_check CHECK ((jsonb_typeof(content) = 'object'::text)),
    CONSTRAINT conversation_revisions_kind_check CHECK ((kind = ANY (ARRAY['report'::text, 'fix'::text])))
);


--
-- Name: conversation_revisions_position_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.conversation_revisions ALTER COLUMN "position" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.conversation_revisions_position_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: conversations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conversations (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text,
    created_by_user_id text,
    agent_key text NOT NULL,
    title text,
    status public.conversation_status DEFAULT 'open'::public.conversation_status NOT NULL,
    boxd_machine_id text,
    opencode_server_url text,
    opencode_session_id text,
    opencode_version text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    closed_at timestamp with time zone,
    composio_session_id text,
    composio_mcp_url text,
    CONSTRAINT conversations_agent_key_check CHECK ((length(agent_key) > 0))
);


--
-- Name: deploys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deploys (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    environment public.environment DEFAULT 'production'::public.environment NOT NULL,
    first_seen_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    notified_at timestamp with time zone
);


--
-- Name: discord_guild_connections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discord_guild_connections (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    guild_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: error_group_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.error_group_events (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    error_group_id text NOT NULL,
    investigation_id text,
    type public.error_group_event_type NOT NULL,
    payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: error_group_refs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.error_group_refs (
    grouping_ref uuid NOT NULL,
    error_group_id text NOT NULL,
    project_id text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: error_group_search_docs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.error_group_search_docs (
    error_group_id text NOT NULL,
    project_id text NOT NULL,
    description text NOT NULL,
    description_hash text NOT NULL,
    embedding public.vector(1536) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: error_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.error_groups (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    fingerprint text NOT NULL,
    message text NOT NULL,
    culprit text,
    first_seen_at timestamp with time zone NOT NULL,
    last_seen_at timestamp with time zone NOT NULL,
    resolved_at timestamp with time zone,
    first_deploy_id text NOT NULL,
    occurrence_count bigint DEFAULT 0 NOT NULL,
    daily_counts jsonb DEFAULT '{}'::jsonb NOT NULL,
    counts_by_release jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    classification public.error_group_classification,
    severity public.error_group_severity,
    triaged_at timestamp with time zone,
    error_type text NOT NULL,
    error_code text,
    regressed_at timestamp with time zone,
    regressed_in_deploy_id text,
    resolution_state public.resolution_state DEFAULT 'open'::public.resolution_state NOT NULL,
    resolved_by_investigation_id text,
    resolved_in_deploy_id text,
    resolved_via public.resolved_via,
    regression_armed_at timestamp with time zone,
    headline text,
    error_alerted_at timestamp with time zone,
    pending_resolution_type public.pending_resolution_type,
    pending_resolution_commit_sha text,
    pending_resolution_requested_at timestamp with time zone,
    latest_seen_deploy_at timestamp with time zone,
    environment_stats jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT error_groups_pending_resolution_fields_check CHECK ((((pending_resolution_type IS NULL) AND (pending_resolution_commit_sha IS NULL) AND (pending_resolution_requested_at IS NULL)) OR ((pending_resolution_type IS NOT NULL) AND (pending_resolution_requested_at IS NOT NULL) AND (((pending_resolution_type = 'commit'::public.pending_resolution_type) AND (pending_resolution_commit_sha IS NOT NULL)) OR ((pending_resolution_type = 'next_deploy'::public.pending_resolution_type) AND (pending_resolution_commit_sha IS NULL))))))
);


--
-- Name: execution_metrics_1m_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.execution_metrics_1m ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.execution_metrics_1m_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: execution_metrics_rollup_days; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.execution_metrics_rollup_days (
    bucket_start timestamp with time zone NOT NULL,
    rolled_up_at timestamp with time zone DEFAULT now() NOT NULL,
    raw_pruned boolean DEFAULT false NOT NULL,
    CONSTRAINT execution_metrics_rollup_days_bucket_start_check CHECK ((bucket_start = (date_trunc('day'::text, (bucket_start AT TIME ZONE 'UTC'::text)) AT TIME ZONE 'UTC'::text)))
);


--
-- Name: execution_recording_activations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.execution_recording_activations (
    organization_id text NOT NULL,
    project_id text NOT NULL,
    environment public.environment NOT NULL,
    execution_key text NOT NULL,
    activated_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    duration_ms integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: execution_recording_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.execution_recording_sessions (
    id text NOT NULL,
    project_id text NOT NULL,
    organization_id text NOT NULL,
    environment public.environment NOT NULL,
    execution_key text NOT NULL,
    requested_count integer NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    status text NOT NULL,
    settings_overrides jsonb,
    created_by text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    cancelled_at timestamp with time zone,
    CONSTRAINT execution_recording_sessions_count_check CHECK (((requested_count >= 1) AND (requested_count <= 60))),
    CONSTRAINT execution_recording_sessions_status_check CHECK ((status = ANY (ARRAY['active'::text, 'cancelled'::text, 'expired'::text, 'complete'::text])))
);


--
-- Name: execution_recordings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.execution_recordings (
    id text NOT NULL,
    session_id text NOT NULL,
    project_id text NOT NULL,
    organization_id text NOT NULL,
    environment public.environment NOT NULL,
    execution_key text NOT NULL,
    execution_id text NOT NULL,
    outcome text NOT NULL,
    occurrence_id text,
    capture_completeness text NOT NULL,
    capture_reason text,
    function_values text NOT NULL,
    state jsonb NOT NULL,
    state_bytes integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    release text NOT NULL,
    kind text NOT NULL,
    request_method text,
    request_status integer,
    duration_ms double precision,
    CONSTRAINT execution_recordings_function_values_check CHECK ((function_values = ANY (ARRAY['full'::text, 'selective'::text, 'none'::text]))),
    CONSTRAINT execution_recordings_kind_check CHECK ((kind = ANY (ARRAY['http'::text, 'serverless'::text, 'job'::text, 'scheduled'::text, 'custom'::text, 'interaction'::text, 'detached'::text]))),
    CONSTRAINT execution_recordings_list_metrics_check CHECK ((((request_status IS NULL) OR (request_status >= 0)) AND ((duration_ms IS NULL) OR (duration_ms >= (0)::double precision)))),
    CONSTRAINT execution_recordings_outcome_check CHECK ((outcome = ANY (ARRAY['success'::text, 'error'::text])))
);


--
-- Name: function_metrics_1m_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.function_metrics_1m ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.function_metrics_1m_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: function_metrics_rollup_days; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.function_metrics_rollup_days (
    bucket_start timestamp with time zone NOT NULL,
    rolled_up_at timestamp with time zone DEFAULT now() NOT NULL,
    raw_pruned boolean DEFAULT false NOT NULL,
    CONSTRAINT function_metrics_rollup_days_bucket_start_check CHECK ((bucket_start = (date_trunc('day'::text, (bucket_start AT TIME ZONE 'UTC'::text)) AT TIME ZONE 'UTC'::text)))
);


--
-- Name: functions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.functions ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.functions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: github_installations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.github_installations (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    installation_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: ingest_idempotency_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ingest_idempotency_keys (
    key text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: instrumentation_manifest_uploads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.instrumentation_manifest_uploads (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    fingerprint text NOT NULL,
    status text NOT NULL,
    upload_token_hash text,
    reserved_until timestamp with time zone,
    manifest_id text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT instrumentation_manifest_uploads_status_shape_check CHECK ((((status = 'pending'::text) AND (upload_token_hash IS NOT NULL) AND (reserved_until IS NOT NULL) AND (manifest_id IS NULL)) OR ((status = 'stored'::text) AND (upload_token_hash IS NULL) AND (reserved_until IS NULL) AND (manifest_id IS NOT NULL))))
);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN id SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN organization_id SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN project_id SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN release SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN fingerprint SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN status SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN upload_token_hash SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN reserved_until SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN manifest_id SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN created_at SET (pg_attver=2658840296);
ALTER TABLE ONLY public.instrumentation_manifest_uploads ALTER COLUMN updated_at SET (pg_attver=2658840296);


--
-- Name: instrumentation_manifests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.instrumentation_manifests (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    schema_version integer NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    path_index jsonb DEFAULT '{"paths": {}}'::jsonb NOT NULL,
    verification_status text,
    verification jsonb,
    source_roots jsonb,
    sources jsonb DEFAULT '[]'::jsonb NOT NULL
);
ALTER TABLE ONLY public.instrumentation_manifests ALTER COLUMN verification SET (pg_attver=2658890856);
ALTER TABLE ONLY public.instrumentation_manifests ALTER COLUMN source_roots SET (pg_attver=3146847448);
ALTER TABLE ONLY public.instrumentation_manifests ALTER COLUMN sources SET (pg_attver=3146847912);


--
-- Name: investigations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.investigations (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    error_group_id text NOT NULL,
    trigger_reason public.investigation_trigger NOT NULL,
    status public.investigation_status DEFAULT 'pending'::public.investigation_status NOT NULL,
    confidence public.investigation_confidence,
    summary text,
    deploy_id text NOT NULL,
    agent_version text NOT NULL,
    notified_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at timestamp with time zone,
    started_at timestamp with time zone,
    retry_count integer DEFAULT 0 NOT NULL,
    fix_pr_number integer,
    remediation_type public.remediation_type,
    previous_investigation_id text,
    claim_generation integer DEFAULT 0 NOT NULL,
    conversation_id text,
    fix_pr_revision_id text
);


--
-- Name: invitation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invitation (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    email text NOT NULL,
    role text,
    status text NOT NULL,
    "expiresAt" timestamp with time zone NOT NULL,
    "createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "inviterId" text NOT NULL
);


--
-- Name: jwks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jwks (
    id text NOT NULL,
    "publicKey" text NOT NULL,
    "privateKey" text NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "expiresAt" timestamp with time zone,
    alg text,
    crv text
);
ALTER TABLE ONLY public.jwks ALTER COLUMN id SET (pg_attver=2658362344);
ALTER TABLE ONLY public.jwks ALTER COLUMN "publicKey" SET (pg_attver=2658362344);
ALTER TABLE ONLY public.jwks ALTER COLUMN "privateKey" SET (pg_attver=2658362344);
ALTER TABLE ONLY public.jwks ALTER COLUMN "createdAt" SET (pg_attver=2658362344);
ALTER TABLE ONLY public.jwks ALTER COLUMN "expiresAt" SET (pg_attver=2658362344);
ALTER TABLE ONLY public.jwks ALTER COLUMN alg SET (pg_attver=2658362344);
ALTER TABLE ONLY public.jwks ALTER COLUMN crv SET (pg_attver=2658362344);


--
-- Name: mcp_feedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mcp_feedback (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    user_id text NOT NULL,
    client_id text NOT NULL,
    kind public.mcp_feedback_kind NOT NULL,
    trying_to_do text NOT NULL,
    tool text,
    suggested_shape text,
    details text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN id SET (pg_attver=2658656904);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN user_id SET (pg_attver=2658656904);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN client_id SET (pg_attver=2658656904);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN kind SET (pg_attver=2658656904);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN trying_to_do SET (pg_attver=2658656904);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN tool SET (pg_attver=2658656904);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN suggested_shape SET (pg_attver=2658656904);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN details SET (pg_attver=2658656904);
ALTER TABLE ONLY public.mcp_feedback ALTER COLUMN created_at SET (pg_attver=2658656904);


--
-- Name: member; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "userId" text NOT NULL,
    role text NOT NULL,
    "createdAt" timestamp with time zone NOT NULL
);


--
-- Name: metric_batches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.metric_batches (
    project_id text NOT NULL,
    producer_id uuid NOT NULL,
    batch_id uuid NOT NULL,
    environment public.environment NOT NULL,
    digest text NOT NULL,
    coverage jsonb NOT NULL,
    received_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT metric_batches_digest_format CHECK ((digest ~ '^[0-9a-f]{64}$'::text))
);


--
-- Name: model_pricing; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.model_pricing (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    provider text NOT NULL,
    region text NOT NULL,
    canonical_model text NOT NULL,
    provider_model_id text NOT NULL,
    input_per_mtok numeric(12,4) NOT NULL,
    output_per_mtok numeric(12,4) NOT NULL,
    cache_read_per_mtok numeric(12,4) DEFAULT 0 NOT NULL,
    cache_write_per_mtok numeric(12,4) DEFAULT 0 NOT NULL,
    effective_from timestamp with time zone NOT NULL,
    effective_to timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    gateway text NOT NULL
);


--
-- Name: oauthAccessToken; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."oauthAccessToken" (
    id text NOT NULL,
    token text NOT NULL,
    "clientId" text NOT NULL,
    "sessionId" text,
    "userId" text,
    "referenceId" text,
    "authorizationCodeId" text,
    resources jsonb,
    "requestedUserInfoClaims" jsonb,
    "refreshId" text,
    "expiresAt" timestamp with time zone NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    revoked timestamp with time zone,
    confirmation jsonb,
    scopes jsonb NOT NULL
);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN id SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN token SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "clientId" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "sessionId" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "userId" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "referenceId" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "authorizationCodeId" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN resources SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "requestedUserInfoClaims" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "refreshId" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "expiresAt" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN "createdAt" SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN revoked SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN confirmation SET (pg_attver=2658517456);
ALTER TABLE ONLY public."oauthAccessToken" ALTER COLUMN scopes SET (pg_attver=2658517456);


--
-- Name: oauthClient; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."oauthClient" (
    id text NOT NULL,
    "clientId" text NOT NULL,
    "clientSecret" text,
    "clientDiscoveryId" text,
    disabled boolean,
    "skipConsent" boolean,
    "enableEndSession" boolean,
    "subjectType" text,
    scopes jsonb,
    "clientCredentialsScopes" jsonb,
    "userId" text,
    "createdAt" timestamp with time zone,
    "updatedAt" timestamp with time zone,
    name text,
    uri text,
    icon text,
    contacts jsonb,
    tos text,
    policy text,
    "softwareId" text,
    "softwareVersion" text,
    "softwareStatement" text,
    "redirectUris" jsonb NOT NULL,
    "postLogoutRedirectUris" jsonb,
    "backchannelLogoutUri" text,
    "backchannelLogoutSessionRequired" boolean,
    "tokenEndpointAuthMethod" text,
    "applicationType" text,
    jwks text,
    "jwksUri" text,
    "grantTypes" jsonb,
    "responseTypes" jsonb,
    "requirePKCE" boolean,
    "dpopBoundAccessTokens" boolean,
    "referenceId" text,
    metadata jsonb
);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN id SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "clientId" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "clientSecret" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "clientDiscoveryId" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN disabled SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "skipConsent" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "enableEndSession" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "subjectType" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN scopes SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "clientCredentialsScopes" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "userId" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "createdAt" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "updatedAt" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN name SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN uri SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN icon SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN contacts SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN tos SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN policy SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "softwareId" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "softwareVersion" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "softwareStatement" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "redirectUris" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "postLogoutRedirectUris" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "backchannelLogoutUri" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "backchannelLogoutSessionRequired" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "tokenEndpointAuthMethod" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "applicationType" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN jwks SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "jwksUri" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "grantTypes" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "responseTypes" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "requirePKCE" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "dpopBoundAccessTokens" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN "referenceId" SET (pg_attver=2658380208);
ALTER TABLE ONLY public."oauthClient" ALTER COLUMN metadata SET (pg_attver=2658380208);


--
-- Name: oauthClientAssertion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."oauthClientAssertion" (
    id text NOT NULL,
    "expiresAt" timestamp with time zone NOT NULL
);
ALTER TABLE ONLY public."oauthClientAssertion" ALTER COLUMN id SET (pg_attver=2658587360);
ALTER TABLE ONLY public."oauthClientAssertion" ALTER COLUMN "expiresAt" SET (pg_attver=2658587360);


--
-- Name: oauthClientResource; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."oauthClientResource" (
    id text NOT NULL,
    "clientId" text NOT NULL,
    "resourceId" text NOT NULL,
    metadata jsonb,
    "createdAt" timestamp with time zone
);
ALTER TABLE ONLY public."oauthClientResource" ALTER COLUMN id SET (pg_attver=2658443792);
ALTER TABLE ONLY public."oauthClientResource" ALTER COLUMN "clientId" SET (pg_attver=2658443792);
ALTER TABLE ONLY public."oauthClientResource" ALTER COLUMN "resourceId" SET (pg_attver=2658443792);
ALTER TABLE ONLY public."oauthClientResource" ALTER COLUMN metadata SET (pg_attver=2658443792);
ALTER TABLE ONLY public."oauthClientResource" ALTER COLUMN "createdAt" SET (pg_attver=2658443792);


--
-- Name: oauthConsent; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."oauthConsent" (
    id text NOT NULL,
    "clientId" text NOT NULL,
    "userId" text,
    "referenceId" text,
    resources jsonb,
    "requestedUserInfoClaims" jsonb,
    scopes jsonb NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN id SET (pg_attver=2658559728);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN "clientId" SET (pg_attver=2658559728);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN "userId" SET (pg_attver=2658559728);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN "referenceId" SET (pg_attver=2658559728);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN resources SET (pg_attver=2658559728);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN "requestedUserInfoClaims" SET (pg_attver=2658559728);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN scopes SET (pg_attver=2658559728);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN "createdAt" SET (pg_attver=2658559728);
ALTER TABLE ONLY public."oauthConsent" ALTER COLUMN "updatedAt" SET (pg_attver=2658559728);


--
-- Name: oauthRefreshToken; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."oauthRefreshToken" (
    id text NOT NULL,
    token text NOT NULL,
    "clientId" text NOT NULL,
    "sessionId" text,
    "userId" text NOT NULL,
    "referenceId" text,
    "authorizationCodeId" text,
    resources jsonb,
    "requestedUserInfoClaims" jsonb,
    "expiresAt" timestamp with time zone NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    revoked timestamp with time zone,
    "rotatedAt" timestamp with time zone,
    "rotationReplayResponse" text,
    "rotationReplayExpiresAt" timestamp with time zone,
    "authTime" timestamp with time zone,
    confirmation jsonb,
    scopes jsonb NOT NULL
);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN id SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN token SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "clientId" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "sessionId" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "userId" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "referenceId" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "authorizationCodeId" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN resources SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "requestedUserInfoClaims" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "expiresAt" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "createdAt" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN revoked SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "rotatedAt" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "rotationReplayResponse" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "rotationReplayExpiresAt" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN "authTime" SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN confirmation SET (pg_attver=2658473200);
ALTER TABLE ONLY public."oauthRefreshToken" ALTER COLUMN scopes SET (pg_attver=2658473200);


--
-- Name: oauthResource; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."oauthResource" (
    id text NOT NULL,
    identifier text NOT NULL,
    name text NOT NULL,
    "accessTokenTtl" integer,
    "refreshTokenTtl" integer,
    "signingAlgorithm" text,
    "signingKeyId" text,
    "allowedScopes" jsonb,
    "customClaims" jsonb,
    "dpopBoundAccessTokensRequired" boolean,
    disabled boolean,
    "createdAt" timestamp with time zone,
    "updatedAt" timestamp with time zone,
    "policyVersion" integer,
    metadata jsonb
);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN id SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN identifier SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN name SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "accessTokenTtl" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "refreshTokenTtl" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "signingAlgorithm" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "signingKeyId" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "allowedScopes" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "customClaims" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "dpopBoundAccessTokensRequired" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN disabled SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "createdAt" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "updatedAt" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN "policyVersion" SET (pg_attver=2658417504);
ALTER TABLE ONLY public."oauthResource" ALTER COLUMN metadata SET (pg_attver=2658417504);


--
-- Name: occurrence_runtime_states; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.occurrence_runtime_states (
    occurrence_id text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    schema_version integer NOT NULL,
    execution_id text NOT NULL,
    execution_kind text NOT NULL,
    execution_duration_ms double precision NOT NULL,
    recorder_inline_wall_time_ms double precision,
    event_count integer NOT NULL,
    state_bytes integer NOT NULL,
    events_truncated boolean DEFAULT false NOT NULL,
    truncated_events_dropped integer DEFAULT 0 NOT NULL,
    capture_completeness text DEFAULT 'complete'::text NOT NULL,
    capture_reason text,
    values_dropped_by_memory_budget integer DEFAULT 0 CONSTRAINT occurrence_runtime_states_values_dropped_by_memory_bud_not_null NOT NULL,
    events_dropped_by_memory_budget integer DEFAULT 0 CONSTRAINT occurrence_runtime_states_events_dropped_by_memory_bud_not_null NOT NULL,
    state jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT occurrence_runtime_states_capture_completeness_check CHECK ((capture_completeness = ANY (ARRAY['complete'::text, 'partial'::text]))),
    CONSTRAINT occurrence_runtime_states_execution_kind_check CHECK ((execution_kind = ANY (ARRAY['http'::text, 'serverless'::text, 'job'::text, 'scheduled'::text, 'custom'::text, 'interaction'::text, 'detached'::text]))),
    CONSTRAINT occurrence_runtime_states_nonnegative_metrics_check CHECK (((schema_version > 0) AND (execution_duration_ms >= (0)::double precision) AND ((recorder_inline_wall_time_ms IS NULL) OR (recorder_inline_wall_time_ms >= (0)::double precision)) AND (event_count >= 0) AND (state_bytes >= 0) AND (truncated_events_dropped >= 0) AND (values_dropped_by_memory_budget >= 0) AND (events_dropped_by_memory_budget >= 0)))
);


--
-- Name: occurrences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.occurrences (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    error_group_id text NOT NULL,
    deploy_id text NOT NULL,
    release text NOT NULL,
    environment public.environment DEFAULT 'production'::public.environment NOT NULL,
    origin public.error_origin DEFAULT 'server'::public.error_origin NOT NULL,
    sample_reason public.occurrence_sample_reason NOT NULL,
    message text NOT NULL,
    stack_frames jsonb NOT NULL,
    request_method text,
    request_route text,
    request_status integer,
    occurred_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    resolution public.frame_resolution
);


--
-- Name: organization; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization (
    id text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    logo text,
    "createdAt" timestamp with time zone NOT NULL,
    metadata text,
    onboarding_completed_at timestamp with time zone,
    usage_exempt boolean DEFAULT false NOT NULL,
    "stripeCustomerId" text
);


--
-- Name: organization_billing_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_billing_settings (
    organization_id text NOT NULL,
    metrics_storage_spend_limit_usd numeric(12,4),
    CONSTRAINT organization_billing_settings_spend_limit_check CHECK (((metrics_storage_spend_limit_usd IS NULL) OR (metrics_storage_spend_limit_usd >= (0)::numeric)))
);
ALTER TABLE ONLY public.organization_billing_settings ALTER COLUMN organization_id SET (pg_attver=3106540496);
ALTER TABLE ONLY public.organization_billing_settings ALTER COLUMN metrics_storage_spend_limit_usd SET (pg_attver=3106540496);


--
-- Name: organization_credit_account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_credit_account (
    organization_id text NOT NULL,
    included_available_usd numeric(12,4) DEFAULT 0 NOT NULL,
    purchased_available_usd numeric(12,4) DEFAULT 0 NOT NULL,
    included_period_start timestamp with time zone,
    CONSTRAINT organization_credit_account_included_available_usd_check CHECK ((included_available_usd >= (0)::numeric)),
    CONSTRAINT organization_credit_account_purchased_available_usd_check CHECK ((purchased_available_usd >= (0)::numeric))
);
ALTER TABLE ONLY public.organization_credit_account ALTER COLUMN organization_id SET (pg_attver=3106336416);
ALTER TABLE ONLY public.organization_credit_account ALTER COLUMN included_available_usd SET (pg_attver=3106336416);
ALTER TABLE ONLY public.organization_credit_account ALTER COLUMN purchased_available_usd SET (pg_attver=3106336416);
ALTER TABLE ONLY public.organization_credit_account ALTER COLUMN included_period_start SET (pg_attver=3106336416);


--
-- Name: organization_credit_ledger; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_credit_ledger (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    kind public.organization_credit_ledger_kind NOT NULL,
    bucket public.organization_credit_ledger_bucket NOT NULL,
    source public.organization_credit_ledger_source NOT NULL,
    amount_usd numeric(12,4) NOT NULL,
    idempotency_key text NOT NULL,
    investigation_id text,
    conversation_message_id text,
    stripe_checkout_session_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT organization_credit_ledger_idempotency_key_check CHECK ((length(idempotency_key) > 0))
);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN id SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN organization_id SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN kind SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN bucket SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN source SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN amount_usd SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN idempotency_key SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN investigation_id SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN conversation_message_id SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN stripe_checkout_session_id SET (pg_attver=3106363528);
ALTER TABLE ONLY public.organization_credit_ledger ALTER COLUMN created_at SET (pg_attver=3106363528);


--
-- Name: organization_llm_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_llm_usage (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text,
    investigation_id text,
    usage_kind public.organization_llm_usage_kind NOT NULL,
    provider text NOT NULL,
    region text NOT NULL,
    canonical_model text NOT NULL,
    provider_model_id text NOT NULL,
    agent_version text,
    input_tokens integer DEFAULT 0 NOT NULL,
    output_tokens integer DEFAULT 0 NOT NULL,
    cache_read_tokens integer DEFAULT 0 NOT NULL,
    cache_write_tokens integer DEFAULT 0 NOT NULL,
    request_count integer DEFAULT 1 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    gateway text NOT NULL,
    conversation_message_id text
);


--
-- Name: organization_metrics_storage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_metrics_storage (
    organization_id text NOT NULL,
    used_bytes bigint DEFAULT 0 NOT NULL,
    paused_at timestamp with time zone,
    CONSTRAINT organization_metrics_storage_used_bytes_check CHECK ((used_bytes >= 0))
);
ALTER TABLE ONLY public.organization_metrics_storage ALTER COLUMN organization_id SET (pg_attver=3106457240);
ALTER TABLE ONLY public.organization_metrics_storage ALTER COLUMN used_bytes SET (pg_attver=3106457240);
ALTER TABLE ONLY public.organization_metrics_storage ALTER COLUMN paused_at SET (pg_attver=3106457240);


--
-- Name: organization_metrics_storage_invoice; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_metrics_storage_invoice (
    organization_id text NOT NULL,
    period_start timestamp with time zone NOT NULL,
    period_end timestamp with time zone NOT NULL,
    amount_cents integer NOT NULL,
    stripe_invoice_item_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    stripe_invoice_id text,
    settled_at timestamp with time zone,
    CONSTRAINT organization_metrics_storage_invoice_amount_cents_check CHECK ((amount_cents > 0)),
    CONSTRAINT organization_metrics_storage_invoice_stripe_invoice_id_check CHECK (((stripe_invoice_id IS NULL) OR (length(stripe_invoice_id) > 0))),
    CONSTRAINT organization_metrics_storage_invoice_stripe_invoice_item_id_che CHECK (((stripe_invoice_item_id IS NULL) OR (length(stripe_invoice_item_id) > 0)))
);
ALTER TABLE ONLY public.organization_metrics_storage_invoice ALTER COLUMN organization_id SET (pg_attver=3106580344);
ALTER TABLE ONLY public.organization_metrics_storage_invoice ALTER COLUMN period_start SET (pg_attver=3106580344);
ALTER TABLE ONLY public.organization_metrics_storage_invoice ALTER COLUMN period_end SET (pg_attver=3106580344);
ALTER TABLE ONLY public.organization_metrics_storage_invoice ALTER COLUMN amount_cents SET (pg_attver=3106580344);
ALTER TABLE ONLY public.organization_metrics_storage_invoice ALTER COLUMN stripe_invoice_item_id SET (pg_attver=3106580344);
ALTER TABLE ONLY public.organization_metrics_storage_invoice ALTER COLUMN created_at SET (pg_attver=3106580344);
ALTER TABLE ONLY public.organization_metrics_storage_invoice ALTER COLUMN stripe_invoice_id SET (pg_attver=3106608808);
ALTER TABLE ONLY public.organization_metrics_storage_invoice ALTER COLUMN settled_at SET (pg_attver=3106697896);


--
-- Name: organization_metrics_storage_sample; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_metrics_storage_sample (
    organization_id text NOT NULL,
    sampled_at timestamp with time zone NOT NULL,
    used_bytes bigint NOT NULL,
    included_bytes bigint NOT NULL,
    plan text NOT NULL,
    period_start timestamp with time zone,
    period_end timestamp with time zone,
    spend_limit_usd numeric(12,4),
    CONSTRAINT organization_metrics_storage_sample_included_bytes_check CHECK ((included_bytes >= 0)),
    CONSTRAINT organization_metrics_storage_sample_plan_check CHECK ((length(plan) > 0)),
    CONSTRAINT organization_metrics_storage_sample_spend_limit_check CHECK (((spend_limit_usd IS NULL) OR (spend_limit_usd >= (0)::numeric))),
    CONSTRAINT organization_metrics_storage_sample_used_bytes_check CHECK ((used_bytes >= 0))
);
ALTER TABLE ONLY public.organization_metrics_storage_sample ALTER COLUMN organization_id SET (pg_attver=3106484344);
ALTER TABLE ONLY public.organization_metrics_storage_sample ALTER COLUMN sampled_at SET (pg_attver=3106484344);
ALTER TABLE ONLY public.organization_metrics_storage_sample ALTER COLUMN used_bytes SET (pg_attver=3106484344);
ALTER TABLE ONLY public.organization_metrics_storage_sample ALTER COLUMN included_bytes SET (pg_attver=3106484344);
ALTER TABLE ONLY public.organization_metrics_storage_sample ALTER COLUMN plan SET (pg_attver=3106484344);
ALTER TABLE ONLY public.organization_metrics_storage_sample ALTER COLUMN period_start SET (pg_attver=3106576736);
ALTER TABLE ONLY public.organization_metrics_storage_sample ALTER COLUMN period_end SET (pg_attver=3106577192);
ALTER TABLE ONLY public.organization_metrics_storage_sample ALTER COLUMN spend_limit_usd SET (pg_attver=3106654352);


--
-- Name: organization_plan_transition; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_plan_transition (
    organization_id text NOT NULL,
    subscription_id text NOT NULL,
    from_plan text NOT NULL,
    to_plan text NOT NULL,
    period_start timestamp with time zone NOT NULL,
    period_end timestamp with time zone NOT NULL,
    detected_at timestamp with time zone DEFAULT now() NOT NULL,
    effective_at timestamp with time zone,
    CONSTRAINT organization_plan_transition_from_plan_check CHECK ((length(from_plan) > 0)),
    CONSTRAINT organization_plan_transition_subscription_id_check CHECK ((length(subscription_id) > 0)),
    CONSTRAINT organization_plan_transition_to_plan_check CHECK ((length(to_plan) > 0))
);
ALTER TABLE ONLY public.organization_plan_transition ALTER COLUMN organization_id SET (pg_attver=3106659000);
ALTER TABLE ONLY public.organization_plan_transition ALTER COLUMN subscription_id SET (pg_attver=3106659000);
ALTER TABLE ONLY public.organization_plan_transition ALTER COLUMN from_plan SET (pg_attver=3106659000);
ALTER TABLE ONLY public.organization_plan_transition ALTER COLUMN to_plan SET (pg_attver=3106659000);
ALTER TABLE ONLY public.organization_plan_transition ALTER COLUMN period_start SET (pg_attver=3106659000);
ALTER TABLE ONLY public.organization_plan_transition ALTER COLUMN period_end SET (pg_attver=3106659000);
ALTER TABLE ONLY public.organization_plan_transition ALTER COLUMN detected_at SET (pg_attver=3106659000);
ALTER TABLE ONLY public.organization_plan_transition ALTER COLUMN effective_at SET (pg_attver=3106659000);


--
-- Name: organization_recording_period_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_recording_period_usage (
    organization_id text NOT NULL,
    period_start timestamp with time zone NOT NULL,
    captured_count integer DEFAULT 0 NOT NULL,
    CONSTRAINT organization_recording_period_usage_captured_count_check CHECK ((captured_count >= 0))
);
ALTER TABLE ONLY public.organization_recording_period_usage ALTER COLUMN organization_id SET (pg_attver=3106516728);
ALTER TABLE ONLY public.organization_recording_period_usage ALTER COLUMN period_start SET (pg_attver=3106516728);
ALTER TABLE ONLY public.organization_recording_period_usage ALTER COLUMN captured_count SET (pg_attver=3106516728);


--
-- Name: organization_sandbox_cleanup; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_sandbox_cleanup (
    boxd_machine_id text NOT NULL,
    organization_id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT organization_sandbox_cleanup_boxd_machine_id_check CHECK ((length(boxd_machine_id) > 0))
);
ALTER TABLE ONLY public.organization_sandbox_cleanup ALTER COLUMN boxd_machine_id SET (pg_attver=3106613488);
ALTER TABLE ONLY public.organization_sandbox_cleanup ALTER COLUMN organization_id SET (pg_attver=3106613488);
ALTER TABLE ONLY public.organization_sandbox_cleanup ALTER COLUMN created_at SET (pg_attver=3106613488);


--
-- Name: organization_sandbox_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_sandbox_usage (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    investigation_id text,
    boxd_machine_id text NOT NULL,
    window_start timestamp with time zone NOT NULL,
    window_end timestamp with time zone NOT NULL,
    cost_micro bigint NOT NULL,
    currency text DEFAULT 'USD'::text NOT NULL,
    cost_usd numeric(12,4) NOT NULL,
    CONSTRAINT organization_sandbox_usage_boxd_machine_id_check CHECK ((length(boxd_machine_id) > 0)),
    CONSTRAINT organization_sandbox_usage_cost_micro_check CHECK ((cost_micro >= 0)),
    CONSTRAINT organization_sandbox_usage_cost_usd_check CHECK ((cost_usd >= (0)::numeric)),
    CONSTRAINT organization_sandbox_usage_window_check CHECK ((window_end >= window_start))
);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN id SET (pg_attver=3106409672);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN organization_id SET (pg_attver=3106409672);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN investigation_id SET (pg_attver=3106409672);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN boxd_machine_id SET (pg_attver=3106409672);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN window_start SET (pg_attver=3106409672);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN window_end SET (pg_attver=3106409672);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN cost_micro SET (pg_attver=3106409672);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN currency SET (pg_attver=3106409672);
ALTER TABLE ONLY public.organization_sandbox_usage ALTER COLUMN cost_usd SET (pg_attver=3106409672);


--
-- Name: organization_toolkit_connection; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_toolkit_connection (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    toolkit_slug text NOT NULL,
    composio_connected_account_id text CONSTRAINT organization_toolkit_connec_composio_connected_account_not_null NOT NULL,
    display_name text NOT NULL,
    connected_by_user_id text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: organization_usage_topup; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organization_usage_topup (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    stripe_checkout_session_id text NOT NULL,
    paid_usd numeric(12,4) NOT NULL,
    credit_usd numeric(12,4) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT organization_usage_topup_credit_usd_check CHECK ((credit_usd > (0)::numeric)),
    CONSTRAINT organization_usage_topup_paid_usd_check CHECK ((paid_usd > (0)::numeric)),
    CONSTRAINT organization_usage_topup_stripe_checkout_session_id_check CHECK ((length(stripe_checkout_session_id) > 0))
);


--
-- Name: project; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    allowed_origins text[] DEFAULT '{}'::text[] NOT NULL
);


--
-- Name: project_api_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_api_keys (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    project_id text NOT NULL,
    api_key_hash text NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: project_dsns; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_dsns (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    project_id text NOT NULL,
    public_key text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: project_integration; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_integration (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    project_id text NOT NULL,
    kind public.project_integration_kind NOT NULL,
    github_installation_id text,
    config jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    guild_id text,
    slack_installation_id text
);


--
-- Name: project_toolkit_binding; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_toolkit_binding (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    project_id text NOT NULL,
    organization_toolkit_connection_id text CONSTRAINT project_toolkit_binding_organization_toolkit_connectio_not_null NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_migrations (
    version character varying NOT NULL
);


--
-- Name: sdk_instances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sdk_instances (
    project_id text NOT NULL,
    instance_id text NOT NULL,
    organization_id text NOT NULL,
    environment public.environment NOT NULL,
    sdk_name text NOT NULL,
    sdk_version text NOT NULL,
    release text NOT NULL,
    pid integer,
    started_at timestamp with time zone NOT NULL,
    last_seen_at timestamp with time zone NOT NULL,
    reported_mode text NOT NULL,
    reported_settings jsonb NOT NULL,
    capabilities text[] DEFAULT '{}'::text[] NOT NULL,
    CONSTRAINT sdk_instances_reported_mode_check CHECK ((reported_mode = ANY (ARRAY['full'::text, 'adaptive'::text])))
);


--
-- Name: session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session (
    id text NOT NULL,
    "expiresAt" timestamp with time zone NOT NULL,
    token text NOT NULL,
    "createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL,
    "ipAddress" text,
    "userAgent" text,
    "userId" text NOT NULL,
    "activeOrganizationId" text
);


--
-- Name: slack_alert_threads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.slack_alert_threads (
    organization_id text NOT NULL,
    channel_id text NOT NULL,
    thread_ts text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: slack_installations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.slack_installations (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    team_id text NOT NULL,
    team_name text NOT NULL,
    bot_user_id text NOT NULL,
    encrypted_bot_token text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: source_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.source_files (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    path text NOT NULL,
    content text,
    fetched_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: subscription; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription (
    id text NOT NULL,
    plan text NOT NULL,
    "referenceId" text NOT NULL,
    "stripeCustomerId" text,
    "stripeSubscriptionId" text,
    status text NOT NULL,
    "periodStart" timestamp with time zone,
    "periodEnd" timestamp with time zone,
    "trialStart" timestamp with time zone,
    "trialEnd" timestamp with time zone,
    "cancelAtPeriodEnd" boolean,
    "cancelAt" timestamp with time zone,
    "canceledAt" timestamp with time zone,
    "endedAt" timestamp with time zone,
    seats integer,
    "billingInterval" text,
    "stripeScheduleId" text,
    "planChangedAt" timestamp with time zone
);


--
-- Name: user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."user" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "emailVerified" boolean NOT NULL,
    image text,
    "createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "lastActiveOrganizationId" text,
    "stripeCustomerId" text
);


--
-- Name: verification; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification (
    id text NOT NULL,
    identifier text NOT NULL,
    value text NOT NULL,
    "expiresAt" timestamp with time zone NOT NULL,
    "createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: account account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT account_pkey PRIMARY KEY (id);


--
-- Name: alert_messages alert_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_messages
    ADD CONSTRAINT alert_messages_pkey PRIMARY KEY (id);


--
-- Name: code_snippets code_snippets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.code_snippets
    ADD CONSTRAINT code_snippets_pkey PRIMARY KEY (id);


--
-- Name: code_snippets code_snippets_project_release_path_line_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.code_snippets
    ADD CONSTRAINT code_snippets_project_release_path_line_key UNIQUE (project_id, release, path, target_line);


--
-- Name: conversation_messages conversation_messages_conversation_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_messages
    ADD CONSTRAINT conversation_messages_conversation_id_id_key UNIQUE (conversation_id, id);


--
-- Name: conversation_messages conversation_messages_conversation_id_position_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_messages
    ADD CONSTRAINT conversation_messages_conversation_id_position_key UNIQUE (conversation_id, "position");


--
-- Name: conversation_messages conversation_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_messages
    ADD CONSTRAINT conversation_messages_pkey PRIMARY KEY (id);


--
-- Name: conversation_revisions conversation_revisions_conversation_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_revisions
    ADD CONSTRAINT conversation_revisions_conversation_id_id_key UNIQUE (conversation_id, id);


--
-- Name: conversation_revisions conversation_revisions_conversation_id_position_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_revisions
    ADD CONSTRAINT conversation_revisions_conversation_id_position_key UNIQUE (conversation_id, "position");


--
-- Name: conversation_revisions conversation_revisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_revisions
    ADD CONSTRAINT conversation_revisions_pkey PRIMARY KEY (id);


--
-- Name: conversations conversations_id_organization_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_id_organization_id_key UNIQUE (id, organization_id);


--
-- Name: conversations conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);


--
-- Name: deploys deploys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deploys
    ADD CONSTRAINT deploys_pkey PRIMARY KEY (id);


--
-- Name: discord_guild_connections discord_guild_connections_organization_id_guild_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discord_guild_connections
    ADD CONSTRAINT discord_guild_connections_organization_id_guild_id_key UNIQUE (organization_id, guild_id);


--
-- Name: discord_guild_connections discord_guild_connections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discord_guild_connections
    ADD CONSTRAINT discord_guild_connections_pkey PRIMARY KEY (id);


--
-- Name: error_group_events error_group_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_events
    ADD CONSTRAINT error_group_events_pkey PRIMARY KEY (id);


--
-- Name: error_group_refs error_group_refs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_refs
    ADD CONSTRAINT error_group_refs_pkey PRIMARY KEY (project_id, grouping_ref);


--
-- Name: error_group_search_docs error_group_search_docs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_search_docs
    ADD CONSTRAINT error_group_search_docs_pkey PRIMARY KEY (error_group_id);


--
-- Name: error_group_search_docs error_group_search_docs_project_id_description_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_search_docs
    ADD CONSTRAINT error_group_search_docs_project_id_description_hash_key UNIQUE (project_id, description_hash);


--
-- Name: error_groups error_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_pkey PRIMARY KEY (id);


--
-- Name: error_groups error_groups_project_id_fingerprint_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_project_id_fingerprint_key UNIQUE (project_id, fingerprint);


--
-- Name: execution_metrics_1m execution_metrics_1m_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_metrics_1m
    ADD CONSTRAINT execution_metrics_1m_pkey PRIMARY KEY (id);


--
-- Name: execution_metrics_1m execution_metrics_1m_series_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_metrics_1m
    ADD CONSTRAINT execution_metrics_1m_series_key UNIQUE (project_id, environment, release, execution_type_id, measurement_format, bucket_start);


--
-- Name: execution_metrics_daily execution_metrics_daily_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_metrics_daily
    ADD CONSTRAINT execution_metrics_daily_pkey PRIMARY KEY (project_id, environment, release, execution_type_id, measurement_format, bucket_start);


--
-- Name: execution_metrics_rollup_days execution_metrics_rollup_days_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_metrics_rollup_days
    ADD CONSTRAINT execution_metrics_rollup_days_pkey PRIMARY KEY (bucket_start);


--
-- Name: execution_recording_activations execution_recording_activations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recording_activations
    ADD CONSTRAINT execution_recording_activations_pkey PRIMARY KEY (project_id, environment, execution_key);


--
-- Name: execution_recording_sessions execution_recording_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recording_sessions
    ADD CONSTRAINT execution_recording_sessions_pkey PRIMARY KEY (id);


--
-- Name: execution_recordings execution_recordings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recordings
    ADD CONSTRAINT execution_recordings_pkey PRIMARY KEY (id);


--
-- Name: execution_recordings execution_recordings_session_execution_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recordings
    ADD CONSTRAINT execution_recordings_session_execution_id_key UNIQUE (session_id, execution_id);


--
-- Name: execution_types execution_types_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_types
    ADD CONSTRAINT execution_types_id_key UNIQUE (id);


--
-- Name: execution_types execution_types_id_project_environment_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_types
    ADD CONSTRAINT execution_types_id_project_environment_key UNIQUE (id, project_id, environment);


--
-- Name: execution_types execution_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_types
    ADD CONSTRAINT execution_types_pkey PRIMARY KEY (project_id, environment, execution_key);


--
-- Name: function_metrics_1m function_metrics_1m_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_1m
    ADD CONSTRAINT function_metrics_1m_pkey PRIMARY KEY (id);


--
-- Name: function_metrics_1m function_metrics_1m_series_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_1m
    ADD CONSTRAINT function_metrics_1m_series_key UNIQUE (project_id, environment, function_id, execution_type_id, measurement_format, bucket_start);


--
-- Name: function_metrics_daily function_metrics_daily_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_daily
    ADD CONSTRAINT function_metrics_daily_pkey PRIMARY KEY (project_id, environment, function_id, execution_type_id, measurement_format, bucket_start);


--
-- Name: function_metrics_rollup_days function_metrics_rollup_days_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_rollup_days
    ADD CONSTRAINT function_metrics_rollup_days_pkey PRIMARY KEY (bucket_start);


--
-- Name: functions functions_id_project_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.functions
    ADD CONSTRAINT functions_id_project_key UNIQUE (id, project_id);


--
-- Name: functions functions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.functions
    ADD CONSTRAINT functions_pkey PRIMARY KEY (id);


--
-- Name: functions functions_project_logical_release_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.functions
    ADD CONSTRAINT functions_project_logical_release_key UNIQUE (project_id, logical_key, release);


--
-- Name: github_installations github_installations_installation_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.github_installations
    ADD CONSTRAINT github_installations_installation_id_key UNIQUE (installation_id);


--
-- Name: github_installations github_installations_organization_id_installation_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.github_installations
    ADD CONSTRAINT github_installations_organization_id_installation_id_key UNIQUE (organization_id, installation_id);


--
-- Name: github_installations github_installations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.github_installations
    ADD CONSTRAINT github_installations_pkey PRIMARY KEY (id);


--
-- Name: ingest_idempotency_keys ingest_idempotency_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingest_idempotency_keys
    ADD CONSTRAINT ingest_idempotency_keys_pkey PRIMARY KEY (key);


--
-- Name: instrumentation_manifest_uploads instrumentation_manifest_uploads_fingerprint_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifest_uploads
    ADD CONSTRAINT instrumentation_manifest_uploads_fingerprint_key UNIQUE (project_id, release, fingerprint);


--
-- Name: instrumentation_manifest_uploads instrumentation_manifest_uploads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifest_uploads
    ADD CONSTRAINT instrumentation_manifest_uploads_pkey PRIMARY KEY (id);


--
-- Name: instrumentation_manifests instrumentation_manifests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifests
    ADD CONSTRAINT instrumentation_manifests_pkey PRIMARY KEY (id);


--
-- Name: instrumentation_manifests instrumentation_manifests_project_release_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifests
    ADD CONSTRAINT instrumentation_manifests_project_release_key UNIQUE (project_id, release);


--
-- Name: investigations investigations_conversation_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_conversation_id_key UNIQUE (conversation_id);


--
-- Name: investigations investigations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_pkey PRIMARY KEY (id);


--
-- Name: invitation invitation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invitation
    ADD CONSTRAINT invitation_pkey PRIMARY KEY (id);


--
-- Name: jwks jwks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jwks
    ADD CONSTRAINT jwks_pkey PRIMARY KEY (id);


--
-- Name: mcp_feedback mcp_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mcp_feedback
    ADD CONSTRAINT mcp_feedback_pkey PRIMARY KEY (id);


--
-- Name: member member_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT member_pkey PRIMARY KEY (id);


--
-- Name: metric_batches metric_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metric_batches
    ADD CONSTRAINT metric_batches_pkey PRIMARY KEY (project_id, producer_id, batch_id);


--
-- Name: model_pricing model_pricing_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.model_pricing
    ADD CONSTRAINT model_pricing_pkey PRIMARY KEY (id);


--
-- Name: oauthAccessToken oauthAccessToken_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthAccessToken"
    ADD CONSTRAINT "oauthAccessToken_pkey" PRIMARY KEY (id);


--
-- Name: oauthAccessToken oauthAccessToken_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthAccessToken"
    ADD CONSTRAINT "oauthAccessToken_token_key" UNIQUE (token);


--
-- Name: oauthClientAssertion oauthClientAssertion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthClientAssertion"
    ADD CONSTRAINT "oauthClientAssertion_pkey" PRIMARY KEY (id);


--
-- Name: oauthClientResource oauthClientResource_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthClientResource"
    ADD CONSTRAINT "oauthClientResource_pkey" PRIMARY KEY (id);


--
-- Name: oauthClient oauthClient_clientId_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthClient"
    ADD CONSTRAINT "oauthClient_clientId_key" UNIQUE ("clientId");


--
-- Name: oauthClient oauthClient_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthClient"
    ADD CONSTRAINT "oauthClient_pkey" PRIMARY KEY (id);


--
-- Name: oauthConsent oauthConsent_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthConsent"
    ADD CONSTRAINT "oauthConsent_pkey" PRIMARY KEY (id);


--
-- Name: oauthRefreshToken oauthRefreshToken_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthRefreshToken"
    ADD CONSTRAINT "oauthRefreshToken_pkey" PRIMARY KEY (id);


--
-- Name: oauthRefreshToken oauthRefreshToken_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthRefreshToken"
    ADD CONSTRAINT "oauthRefreshToken_token_key" UNIQUE (token);


--
-- Name: oauthResource oauthResource_identifier_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthResource"
    ADD CONSTRAINT "oauthResource_identifier_key" UNIQUE (identifier);


--
-- Name: oauthResource oauthResource_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthResource"
    ADD CONSTRAINT "oauthResource_pkey" PRIMARY KEY (id);


--
-- Name: occurrence_runtime_states occurrence_runtime_states_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrence_runtime_states
    ADD CONSTRAINT occurrence_runtime_states_pkey PRIMARY KEY (occurrence_id);


--
-- Name: occurrences occurrences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrences
    ADD CONSTRAINT occurrences_pkey PRIMARY KEY (id);


--
-- Name: organization_billing_settings organization_billing_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_billing_settings
    ADD CONSTRAINT organization_billing_settings_pkey PRIMARY KEY (organization_id);


--
-- Name: organization_credit_account organization_credit_account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_credit_account
    ADD CONSTRAINT organization_credit_account_pkey PRIMARY KEY (organization_id);


--
-- Name: organization_credit_ledger organization_credit_ledger_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_credit_ledger
    ADD CONSTRAINT organization_credit_ledger_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: organization_credit_ledger organization_credit_ledger_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_credit_ledger
    ADD CONSTRAINT organization_credit_ledger_pkey PRIMARY KEY (id);


--
-- Name: organization_llm_usage organization_llm_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_llm_usage
    ADD CONSTRAINT organization_llm_usage_pkey PRIMARY KEY (id);


--
-- Name: organization_metrics_storage_invoice organization_metrics_storage_invoice_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_metrics_storage_invoice
    ADD CONSTRAINT organization_metrics_storage_invoice_pkey PRIMARY KEY (organization_id, period_start);


--
-- Name: organization_metrics_storage organization_metrics_storage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_metrics_storage
    ADD CONSTRAINT organization_metrics_storage_pkey PRIMARY KEY (organization_id);


--
-- Name: organization_metrics_storage_sample organization_metrics_storage_sample_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_metrics_storage_sample
    ADD CONSTRAINT organization_metrics_storage_sample_pkey PRIMARY KEY (organization_id, sampled_at);


--
-- Name: organization organization_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization
    ADD CONSTRAINT organization_pkey PRIMARY KEY (id);


--
-- Name: organization_plan_transition organization_plan_transition_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_plan_transition
    ADD CONSTRAINT organization_plan_transition_pkey PRIMARY KEY (organization_id, period_start, from_plan, to_plan);


--
-- Name: organization_recording_period_usage organization_recording_period_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_recording_period_usage
    ADD CONSTRAINT organization_recording_period_usage_pkey PRIMARY KEY (organization_id, period_start);


--
-- Name: organization_sandbox_cleanup organization_sandbox_cleanup_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_sandbox_cleanup
    ADD CONSTRAINT organization_sandbox_cleanup_pkey PRIMARY KEY (boxd_machine_id);


--
-- Name: organization_sandbox_usage organization_sandbox_usage_machine_window_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_sandbox_usage
    ADD CONSTRAINT organization_sandbox_usage_machine_window_key UNIQUE (boxd_machine_id, window_end);


--
-- Name: organization_sandbox_usage organization_sandbox_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_sandbox_usage
    ADD CONSTRAINT organization_sandbox_usage_pkey PRIMARY KEY (id);


--
-- Name: organization organization_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization
    ADD CONSTRAINT organization_slug_key UNIQUE (slug);


--
-- Name: organization_toolkit_connection organization_toolkit_connection_composio_account_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_toolkit_connection
    ADD CONSTRAINT organization_toolkit_connection_composio_account_id_key UNIQUE (composio_connected_account_id);


--
-- Name: organization_toolkit_connection organization_toolkit_connection_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_toolkit_connection
    ADD CONSTRAINT organization_toolkit_connection_pkey PRIMARY KEY (id);


--
-- Name: organization_usage_topup organization_usage_topup_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_usage_topup
    ADD CONSTRAINT organization_usage_topup_pkey PRIMARY KEY (id);


--
-- Name: organization_usage_topup organization_usage_topup_stripe_checkout_session_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_usage_topup
    ADD CONSTRAINT organization_usage_topup_stripe_checkout_session_id_key UNIQUE (stripe_checkout_session_id);


--
-- Name: project_api_keys project_api_keys_api_key_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_api_keys
    ADD CONSTRAINT project_api_keys_api_key_hash_key UNIQUE (api_key_hash);


--
-- Name: project_api_keys project_api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_api_keys
    ADD CONSTRAINT project_api_keys_pkey PRIMARY KEY (id);


--
-- Name: project_dsns project_dsns_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_dsns
    ADD CONSTRAINT project_dsns_pkey PRIMARY KEY (id);


--
-- Name: project_dsns project_dsns_public_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_dsns
    ADD CONSTRAINT project_dsns_public_key_key UNIQUE (public_key);


--
-- Name: project project_id_organization_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT project_id_organization_id_key UNIQUE (id, organization_id);


--
-- Name: project_integration project_integration_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_integration
    ADD CONSTRAINT project_integration_pkey PRIMARY KEY (id);


--
-- Name: project_integration project_integration_project_id_kind_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_integration
    ADD CONSTRAINT project_integration_project_id_kind_key UNIQUE (project_id, kind);


--
-- Name: project project_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT project_pkey PRIMARY KEY (id);


--
-- Name: project_toolkit_binding project_toolkit_binding_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_toolkit_binding
    ADD CONSTRAINT project_toolkit_binding_pkey PRIMARY KEY (id);


--
-- Name: project_toolkit_binding project_toolkit_binding_project_id_connection_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_toolkit_binding
    ADD CONSTRAINT project_toolkit_binding_project_id_connection_id_key UNIQUE (project_id, organization_toolkit_connection_id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: sdk_instances sdk_instances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sdk_instances
    ADD CONSTRAINT sdk_instances_pkey PRIMARY KEY (project_id, instance_id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (id);


--
-- Name: session session_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_token_key UNIQUE (token);


--
-- Name: slack_alert_threads slack_alert_threads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.slack_alert_threads
    ADD CONSTRAINT slack_alert_threads_pkey PRIMARY KEY (organization_id);


--
-- Name: slack_installations slack_installations_organization_id_team_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.slack_installations
    ADD CONSTRAINT slack_installations_organization_id_team_id_key UNIQUE (organization_id, team_id);


--
-- Name: slack_installations slack_installations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.slack_installations
    ADD CONSTRAINT slack_installations_pkey PRIMARY KEY (id);


--
-- Name: source_files source_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.source_files
    ADD CONSTRAINT source_files_pkey PRIMARY KEY (id);


--
-- Name: source_files source_files_project_release_path_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.source_files
    ADD CONSTRAINT source_files_project_release_path_key UNIQUE (project_id, release, path);


--
-- Name: subscription subscription_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription
    ADD CONSTRAINT subscription_pkey PRIMARY KEY (id);


--
-- Name: user user_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_email_key UNIQUE (email);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (id);


--
-- Name: verification verification_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification
    ADD CONSTRAINT verification_pkey PRIMARY KEY (id);


--
-- Name: account_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "account_userId_idx" ON public.account USING btree ("userId");


--
-- Name: alert_messages_error_alert_provider_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX alert_messages_error_alert_provider_idx ON public.alert_messages USING btree (error_group_id, provider) WHERE (kind = 'error_alert'::public.alert_message_kind);


--
-- Name: alert_messages_error_group_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_messages_error_group_id_idx ON public.alert_messages USING btree (error_group_id);


--
-- Name: alert_messages_investigation_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_messages_investigation_id_idx ON public.alert_messages USING btree (investigation_id) WHERE (investigation_id IS NOT NULL);


--
-- Name: alert_messages_investigation_result_provider_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX alert_messages_investigation_result_provider_idx ON public.alert_messages USING btree (investigation_id, provider) WHERE (kind = 'investigation_result'::public.alert_message_kind);


--
-- Name: alert_messages_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_messages_organization_id_idx ON public.alert_messages USING btree (organization_id);


--
-- Name: alert_messages_project_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_messages_project_id_idx ON public.alert_messages USING btree (project_id);


--
-- Name: code_snippets_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX code_snippets_expires_at_idx ON public.code_snippets USING btree (expires_at);


--
-- Name: code_snippets_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX code_snippets_organization_id_idx ON public.code_snippets USING btree (organization_id);


--
-- Name: conversation_messages_active_reply_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX conversation_messages_active_reply_idx ON public.conversation_messages USING btree (conversation_id) WHERE ((role = 'assistant'::public.conversation_message_role) AND (sender_type = 'agent'::public.conversation_sender_type) AND (status = ANY (ARRAY['pending'::public.conversation_message_status, 'running'::public.conversation_message_status])));


--
-- Name: conversation_messages_reply_to_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX conversation_messages_reply_to_idx ON public.conversation_messages USING btree (reply_to_message_id) WHERE (reply_to_message_id IS NOT NULL);


--
-- Name: conversations_boxd_machine_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX conversations_boxd_machine_id_idx ON public.conversations USING btree (boxd_machine_id) WHERE (boxd_machine_id IS NOT NULL);


--
-- Name: conversations_organization_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX conversations_organization_created_at_idx ON public.conversations USING btree (organization_id, created_at DESC, id DESC);


--
-- Name: conversations_project_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX conversations_project_id_idx ON public.conversations USING btree (project_id) WHERE (project_id IS NOT NULL);


--
-- Name: deploys_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX deploys_organization_id_idx ON public.deploys USING btree (organization_id);


--
-- Name: deploys_project_id_environment_first_seen_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX deploys_project_id_environment_first_seen_at_idx ON public.deploys USING btree (project_id, environment, first_seen_at DESC);


--
-- Name: deploys_unalerted_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX deploys_unalerted_idx ON public.deploys USING btree (first_seen_at) WHERE (notified_at IS NULL);


--
-- Name: discord_guild_connections_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX discord_guild_connections_organization_id_idx ON public.discord_guild_connections USING btree (organization_id);


--
-- Name: error_group_events_group_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_group_events_group_created_idx ON public.error_group_events USING btree (error_group_id, created_at DESC);


--
-- Name: error_group_refs_error_group_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_group_refs_error_group_id_idx ON public.error_group_refs USING btree (error_group_id);


--
-- Name: error_group_refs_project_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_group_refs_project_expires_at_idx ON public.error_group_refs USING btree (project_id, expires_at);


--
-- Name: error_group_search_docs_project_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_group_search_docs_project_id_idx ON public.error_group_search_docs USING btree (project_id);


--
-- Name: error_groups_empty_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_groups_empty_created_at_idx ON public.error_groups USING btree (project_id, created_at) WHERE (occurrence_count = 0);


--
-- Name: error_groups_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_groups_organization_id_idx ON public.error_groups USING btree (organization_id);


--
-- Name: error_groups_project_id_last_seen_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_groups_project_id_last_seen_at_idx ON public.error_groups USING btree (project_id, last_seen_at DESC);


--
-- Name: error_groups_project_id_resolution_state_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_groups_project_id_resolution_state_idx ON public.error_groups USING btree (project_id, resolution_state);


--
-- Name: error_groups_regressed_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_groups_regressed_at_idx ON public.error_groups USING btree (regressed_at) WHERE (regressed_at IS NOT NULL);


--
-- Name: error_groups_untriaged_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_groups_untriaged_idx ON public.error_groups USING btree (project_id, first_seen_at) WHERE (triaged_at IS NULL);


--
-- Name: execution_metrics_1m_bucket_start_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_metrics_1m_bucket_start_idx ON public.execution_metrics_1m USING btree (bucket_start);


--
-- Name: execution_metrics_daily_bucket_start_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_metrics_daily_bucket_start_idx ON public.execution_metrics_daily USING btree (bucket_start);


--
-- Name: execution_recording_activations_project_env_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_recording_activations_project_env_expires_at_idx ON public.execution_recording_activations USING btree (project_id, environment, expires_at);


--
-- Name: execution_recording_sessions_one_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX execution_recording_sessions_one_active_idx ON public.execution_recording_sessions USING btree (project_id, environment, execution_key) WHERE (status = 'active'::text);


--
-- Name: execution_recording_sessions_project_env_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_recording_sessions_project_env_status_idx ON public.execution_recording_sessions USING btree (project_id, environment, status, expires_at);


--
-- Name: execution_recordings_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_recordings_created_at_idx ON public.execution_recordings USING btree (created_at);


--
-- Name: execution_recordings_project_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_recordings_project_created_idx ON public.execution_recordings USING btree (project_id, created_at);


--
-- Name: execution_recordings_session_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_recordings_session_created_idx ON public.execution_recordings USING btree (session_id, created_at DESC);


--
-- Name: execution_types_last_seen_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_types_last_seen_idx ON public.execution_types USING btree (last_seen_at);


--
-- Name: execution_types_project_env_last_seen_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX execution_types_project_env_last_seen_idx ON public.execution_types USING btree (project_id, environment, last_seen_at DESC);


--
-- Name: function_metrics_1m_bucket_start_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX function_metrics_1m_bucket_start_idx ON public.function_metrics_1m USING btree (bucket_start);


--
-- Name: function_metrics_1m_project_env_bucket_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX function_metrics_1m_project_env_bucket_idx ON public.function_metrics_1m USING btree (project_id, environment, bucket_start);


--
-- Name: function_metrics_1m_project_env_execution_bucket_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX function_metrics_1m_project_env_execution_bucket_idx ON public.function_metrics_1m USING btree (project_id, environment, execution_type_id, bucket_start);


--
-- Name: function_metrics_daily_bucket_start_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX function_metrics_daily_bucket_start_idx ON public.function_metrics_daily USING btree (bucket_start);


--
-- Name: function_metrics_daily_project_env_bucket_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX function_metrics_daily_project_env_bucket_idx ON public.function_metrics_daily USING btree (project_id, environment, bucket_start);


--
-- Name: function_metrics_daily_project_env_execution_bucket_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX function_metrics_daily_project_env_execution_bucket_idx ON public.function_metrics_daily USING btree (project_id, environment, execution_type_id, bucket_start);


--
-- Name: github_installations_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX github_installations_organization_id_idx ON public.github_installations USING btree (organization_id);


--
-- Name: instrumentation_manifest_uploads_manifest_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX instrumentation_manifest_uploads_manifest_id_idx ON public.instrumentation_manifest_uploads USING btree (manifest_id);


--
-- Name: instrumentation_manifest_uploads_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX instrumentation_manifest_uploads_organization_id_idx ON public.instrumentation_manifest_uploads USING btree (organization_id);


--
-- Name: instrumentation_manifests_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX instrumentation_manifests_organization_id_idx ON public.instrumentation_manifests USING btree (organization_id);


--
-- Name: instrumentation_manifests_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX instrumentation_manifests_updated_at_idx ON public.instrumentation_manifests USING btree (updated_at);


--
-- Name: investigations_error_group_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX investigations_error_group_id_created_at_idx ON public.investigations USING btree (error_group_id, created_at DESC);


--
-- Name: investigations_one_active_per_group_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX investigations_one_active_per_group_idx ON public.investigations USING btree (error_group_id) WHERE (status = ANY (ARRAY['pending'::public.investigation_status, 'running'::public.investigation_status]));


--
-- Name: investigations_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX investigations_organization_id_idx ON public.investigations USING btree (organization_id);


--
-- Name: investigations_project_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX investigations_project_id_created_at_idx ON public.investigations USING btree (project_id, created_at DESC);


--
-- Name: invitation_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX invitation_email_idx ON public.invitation USING btree (email);


--
-- Name: invitation_organizationId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "invitation_organizationId_idx" ON public.invitation USING btree ("organizationId");


--
-- Name: mcp_feedback_user_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX mcp_feedback_user_id_created_at_idx ON public.mcp_feedback USING btree (user_id, created_at DESC);


--
-- Name: member_organizationId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "member_organizationId_idx" ON public.member USING btree ("organizationId");


--
-- Name: member_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "member_userId_idx" ON public.member USING btree ("userId");


--
-- Name: metric_batches_received_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX metric_batches_received_at_idx ON public.metric_batches USING btree (received_at);


--
-- Name: model_pricing_lookup_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX model_pricing_lookup_idx ON public.model_pricing USING btree (gateway, provider, region, canonical_model, effective_from DESC);


--
-- Name: model_pricing_one_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX model_pricing_one_active_idx ON public.model_pricing USING btree (gateway, provider, region, canonical_model) WHERE (effective_to IS NULL);


--
-- Name: model_pricing_provider_model_lookup_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX model_pricing_provider_model_lookup_idx ON public.model_pricing USING btree (gateway, provider, region, provider_model_id, effective_from DESC);


--
-- Name: oauthAccessToken_authorizationCodeId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthAccessToken_authorizationCodeId_idx" ON public."oauthAccessToken" USING btree ("authorizationCodeId");


--
-- Name: oauthAccessToken_clientId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthAccessToken_clientId_idx" ON public."oauthAccessToken" USING btree ("clientId");


--
-- Name: oauthAccessToken_refreshId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthAccessToken_refreshId_idx" ON public."oauthAccessToken" USING btree ("refreshId");


--
-- Name: oauthAccessToken_sessionId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthAccessToken_sessionId_idx" ON public."oauthAccessToken" USING btree ("sessionId");


--
-- Name: oauthAccessToken_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthAccessToken_userId_idx" ON public."oauthAccessToken" USING btree ("userId");


--
-- Name: oauthClientResource_clientId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthClientResource_clientId_idx" ON public."oauthClientResource" USING btree ("clientId");


--
-- Name: oauthClientResource_clientId_resourceId_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "oauthClientResource_clientId_resourceId_uidx" ON public."oauthClientResource" USING btree ("clientId", "resourceId");


--
-- Name: oauthClientResource_resourceId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthClientResource_resourceId_idx" ON public."oauthClientResource" USING btree ("resourceId");


--
-- Name: oauthClient_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthClient_userId_idx" ON public."oauthClient" USING btree ("userId");


--
-- Name: oauthConsent_clientId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthConsent_clientId_idx" ON public."oauthConsent" USING btree ("clientId");


--
-- Name: oauthConsent_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthConsent_userId_idx" ON public."oauthConsent" USING btree ("userId");


--
-- Name: oauthRefreshToken_authorizationCodeId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthRefreshToken_authorizationCodeId_idx" ON public."oauthRefreshToken" USING btree ("authorizationCodeId");


--
-- Name: oauthRefreshToken_clientId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthRefreshToken_clientId_idx" ON public."oauthRefreshToken" USING btree ("clientId");


--
-- Name: oauthRefreshToken_sessionId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthRefreshToken_sessionId_idx" ON public."oauthRefreshToken" USING btree ("sessionId");


--
-- Name: oauthRefreshToken_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "oauthRefreshToken_userId_idx" ON public."oauthRefreshToken" USING btree ("userId");


--
-- Name: occurrence_runtime_states_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX occurrence_runtime_states_organization_id_idx ON public.occurrence_runtime_states USING btree (organization_id);


--
-- Name: occurrence_runtime_states_project_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX occurrence_runtime_states_project_created_at_idx ON public.occurrence_runtime_states USING btree (project_id, created_at DESC);


--
-- Name: occurrences_deploy_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX occurrences_deploy_id_idx ON public.occurrences USING btree (deploy_id);


--
-- Name: occurrences_error_group_id_environment_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX occurrences_error_group_id_environment_idx ON public.occurrences USING btree (error_group_id, environment);


--
-- Name: occurrences_error_group_id_occurred_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX occurrences_error_group_id_occurred_at_idx ON public.occurrences USING btree (error_group_id, occurred_at DESC);


--
-- Name: occurrences_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX occurrences_organization_id_idx ON public.occurrences USING btree (organization_id);


--
-- Name: organization_credit_ledger_organization_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organization_credit_ledger_organization_created_at_idx ON public.organization_credit_ledger USING btree (organization_id, created_at);


--
-- Name: organization_llm_usage_conversation_message_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organization_llm_usage_conversation_message_idx ON public.organization_llm_usage USING btree (conversation_message_id) WHERE (conversation_message_id IS NOT NULL);


--
-- Name: organization_llm_usage_investigation_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organization_llm_usage_investigation_idx ON public.organization_llm_usage USING btree (investigation_id);


--
-- Name: organization_llm_usage_org_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organization_llm_usage_org_created_idx ON public.organization_llm_usage USING btree (organization_id, created_at);


--
-- Name: organization_llm_usage_pricing_join_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organization_llm_usage_pricing_join_idx ON public.organization_llm_usage USING btree (gateway, provider, region, canonical_model, created_at);


--
-- Name: organization_toolkit_connection_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organization_toolkit_connection_organization_id_idx ON public.organization_toolkit_connection USING btree (organization_id);


--
-- Name: organization_usage_topup_organization_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX organization_usage_topup_organization_created_at_idx ON public.organization_usage_topup USING btree (organization_id, created_at);


--
-- Name: project_api_keys_project_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_api_keys_project_id_idx ON public.project_api_keys USING btree (project_id);


--
-- Name: project_dsns_project_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_dsns_project_id_idx ON public.project_dsns USING btree (project_id);


--
-- Name: project_integration_github_installation_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_integration_github_installation_id_idx ON public.project_integration USING btree (github_installation_id);


--
-- Name: project_integration_guild_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_integration_guild_id_idx ON public.project_integration USING btree (guild_id);


--
-- Name: project_integration_project_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_integration_project_id_idx ON public.project_integration USING btree (project_id);


--
-- Name: project_integration_slack_installation_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_integration_slack_installation_id_idx ON public.project_integration USING btree (slack_installation_id);


--
-- Name: project_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_organization_id_idx ON public.project USING btree (organization_id);


--
-- Name: project_toolkit_binding_connection_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_toolkit_binding_connection_id_idx ON public.project_toolkit_binding USING btree (organization_toolkit_connection_id);


--
-- Name: project_toolkit_binding_project_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX project_toolkit_binding_project_id_idx ON public.project_toolkit_binding USING btree (project_id);


--
-- Name: sdk_instances_last_seen_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sdk_instances_last_seen_idx ON public.sdk_instances USING btree (last_seen_at);


--
-- Name: sdk_instances_project_env_last_seen_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sdk_instances_project_env_last_seen_idx ON public.sdk_instances USING btree (project_id, environment, last_seen_at DESC);


--
-- Name: session_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "session_userId_idx" ON public.session USING btree ("userId");


--
-- Name: slack_installations_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX slack_installations_organization_id_idx ON public.slack_installations USING btree (organization_id);


--
-- Name: slack_installations_team_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX slack_installations_team_id_idx ON public.slack_installations USING btree (team_id);


--
-- Name: source_files_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX source_files_expires_at_idx ON public.source_files USING btree (expires_at);


--
-- Name: source_files_organization_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX source_files_organization_id_idx ON public.source_files USING btree (organization_id);


--
-- Name: verification_identifier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_identifier_idx ON public.verification USING btree (identifier);


--
-- Name: conversations conversations_enqueue_sandbox_cleanup; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER conversations_enqueue_sandbox_cleanup BEFORE DELETE ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.enqueue_sandbox_cleanup_on_conversation_delete();


--
-- Name: project project_delete_investigations_before_conversations; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER project_delete_investigations_before_conversations BEFORE DELETE ON public.project FOR EACH ROW EXECUTE FUNCTION public.delete_project_investigations_before_conversations();


--
-- Name: subscription subscription_record_plan_transition; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER subscription_record_plan_transition AFTER UPDATE OF plan ON public.subscription FOR EACH ROW EXECUTE FUNCTION public.record_organization_plan_transition();


--
-- Name: account account_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: alert_messages alert_messages_error_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_messages
    ADD CONSTRAINT alert_messages_error_group_id_fkey FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE;


--
-- Name: alert_messages alert_messages_investigation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_messages
    ADD CONSTRAINT alert_messages_investigation_id_fkey FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE CASCADE;


--
-- Name: alert_messages alert_messages_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_messages
    ADD CONSTRAINT alert_messages_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: alert_messages alert_messages_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_messages
    ADD CONSTRAINT alert_messages_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: code_snippets code_snippets_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.code_snippets
    ADD CONSTRAINT code_snippets_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: code_snippets code_snippets_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.code_snippets
    ADD CONSTRAINT code_snippets_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: conversation_messages conversation_messages_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_messages
    ADD CONSTRAINT conversation_messages_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;


--
-- Name: conversation_messages conversation_messages_conversation_id_reply_to_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_messages
    ADD CONSTRAINT conversation_messages_conversation_id_reply_to_message_id_fkey FOREIGN KEY (conversation_id, reply_to_message_id) REFERENCES public.conversation_messages(conversation_id, id) ON DELETE SET NULL (reply_to_message_id);


--
-- Name: conversation_messages conversation_messages_sender_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_messages
    ADD CONSTRAINT conversation_messages_sender_user_id_fkey FOREIGN KEY (sender_user_id) REFERENCES public."user"(id) ON DELETE SET NULL;


--
-- Name: conversation_revisions conversation_revisions_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_revisions
    ADD CONSTRAINT conversation_revisions_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;


--
-- Name: conversation_revisions conversation_revisions_conversation_id_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_revisions
    ADD CONSTRAINT conversation_revisions_conversation_id_message_id_fkey FOREIGN KEY (conversation_id, message_id) REFERENCES public.conversation_messages(conversation_id, id) ON DELETE CASCADE;


--
-- Name: conversations conversations_created_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES public."user"(id) ON DELETE SET NULL;


--
-- Name: conversations conversations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: conversations conversations_project_id_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_project_id_organization_id_fkey FOREIGN KEY (project_id, organization_id) REFERENCES public.project(id, organization_id) ON DELETE CASCADE;


--
-- Name: deploys deploys_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deploys
    ADD CONSTRAINT deploys_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: deploys deploys_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deploys
    ADD CONSTRAINT deploys_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: discord_guild_connections discord_guild_connections_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discord_guild_connections
    ADD CONSTRAINT discord_guild_connections_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: error_group_events error_group_events_error_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_events
    ADD CONSTRAINT error_group_events_error_group_id_fkey FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE;


--
-- Name: error_group_events error_group_events_investigation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_events
    ADD CONSTRAINT error_group_events_investigation_id_fkey FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL;


--
-- Name: error_group_events error_group_events_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_events
    ADD CONSTRAINT error_group_events_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: error_group_refs error_group_refs_error_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_refs
    ADD CONSTRAINT error_group_refs_error_group_id_fkey FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE;


--
-- Name: error_group_refs error_group_refs_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_refs
    ADD CONSTRAINT error_group_refs_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: error_group_search_docs error_group_search_docs_error_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_search_docs
    ADD CONSTRAINT error_group_search_docs_error_group_id_fkey FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE;


--
-- Name: error_group_search_docs error_group_search_docs_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_group_search_docs
    ADD CONSTRAINT error_group_search_docs_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: error_groups error_groups_first_deploy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_first_deploy_id_fkey FOREIGN KEY (first_deploy_id) REFERENCES public.deploys(id) ON DELETE RESTRICT;


--
-- Name: error_groups error_groups_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: error_groups error_groups_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: error_groups error_groups_regressed_in_deploy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_regressed_in_deploy_id_fkey FOREIGN KEY (regressed_in_deploy_id) REFERENCES public.deploys(id) ON DELETE SET NULL;


--
-- Name: error_groups error_groups_resolved_by_investigation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_resolved_by_investigation_id_fkey FOREIGN KEY (resolved_by_investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL;


--
-- Name: error_groups error_groups_resolved_in_deploy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_resolved_in_deploy_id_fkey FOREIGN KEY (resolved_in_deploy_id) REFERENCES public.deploys(id) ON DELETE SET NULL;


--
-- Name: execution_metrics_1m execution_metrics_1m_execution_type_scoped_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_metrics_1m
    ADD CONSTRAINT execution_metrics_1m_execution_type_scoped_fkey FOREIGN KEY (execution_type_id, project_id, environment) REFERENCES public.execution_types(id, project_id, environment) ON DELETE CASCADE;


--
-- Name: execution_metrics_1m execution_metrics_1m_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_metrics_1m
    ADD CONSTRAINT execution_metrics_1m_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: execution_metrics_daily execution_metrics_daily_execution_type_id_project_id_envir_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_metrics_daily
    ADD CONSTRAINT execution_metrics_daily_execution_type_id_project_id_envir_fkey FOREIGN KEY (execution_type_id, project_id, environment) REFERENCES public.execution_types(id, project_id, environment) ON DELETE CASCADE;


--
-- Name: execution_metrics_daily execution_metrics_daily_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_metrics_daily
    ADD CONSTRAINT execution_metrics_daily_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: execution_recording_activations execution_recording_activations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recording_activations
    ADD CONSTRAINT execution_recording_activations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: execution_recording_activations execution_recording_activations_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recording_activations
    ADD CONSTRAINT execution_recording_activations_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: execution_recording_sessions execution_recording_sessions_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recording_sessions
    ADD CONSTRAINT execution_recording_sessions_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: execution_recording_sessions execution_recording_sessions_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recording_sessions
    ADD CONSTRAINT execution_recording_sessions_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: execution_recordings execution_recordings_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recordings
    ADD CONSTRAINT execution_recordings_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: execution_recordings execution_recordings_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recordings
    ADD CONSTRAINT execution_recordings_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: execution_recordings execution_recordings_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_recordings
    ADD CONSTRAINT execution_recordings_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.execution_recording_sessions(id) ON DELETE CASCADE;


--
-- Name: execution_types execution_types_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_types
    ADD CONSTRAINT execution_types_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: execution_types execution_types_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.execution_types
    ADD CONSTRAINT execution_types_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: function_metrics_1m function_metrics_1m_execution_type_scoped_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_1m
    ADD CONSTRAINT function_metrics_1m_execution_type_scoped_fkey FOREIGN KEY (execution_type_id, project_id, environment) REFERENCES public.execution_types(id, project_id, environment) ON DELETE CASCADE;


--
-- Name: function_metrics_1m function_metrics_1m_function_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_1m
    ADD CONSTRAINT function_metrics_1m_function_id_fkey FOREIGN KEY (function_id, project_id) REFERENCES public.functions(id, project_id) ON DELETE CASCADE;


--
-- Name: function_metrics_1m function_metrics_1m_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_1m
    ADD CONSTRAINT function_metrics_1m_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: function_metrics_daily function_metrics_daily_execution_type_id_project_id_enviro_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_daily
    ADD CONSTRAINT function_metrics_daily_execution_type_id_project_id_enviro_fkey FOREIGN KEY (execution_type_id, project_id, environment) REFERENCES public.execution_types(id, project_id, environment) ON DELETE CASCADE;


--
-- Name: function_metrics_daily function_metrics_daily_function_id_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_daily
    ADD CONSTRAINT function_metrics_daily_function_id_project_id_fkey FOREIGN KEY (function_id, project_id) REFERENCES public.functions(id, project_id) ON DELETE CASCADE;


--
-- Name: function_metrics_daily function_metrics_daily_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.function_metrics_daily
    ADD CONSTRAINT function_metrics_daily_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: functions functions_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.functions
    ADD CONSTRAINT functions_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: github_installations github_installations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.github_installations
    ADD CONSTRAINT github_installations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: instrumentation_manifest_uploads instrumentation_manifest_uploads_manifest_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifest_uploads
    ADD CONSTRAINT instrumentation_manifest_uploads_manifest_id_fkey FOREIGN KEY (manifest_id) REFERENCES public.instrumentation_manifests(id) ON DELETE CASCADE;


--
-- Name: instrumentation_manifest_uploads instrumentation_manifest_uploads_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifest_uploads
    ADD CONSTRAINT instrumentation_manifest_uploads_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: instrumentation_manifest_uploads instrumentation_manifest_uploads_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifest_uploads
    ADD CONSTRAINT instrumentation_manifest_uploads_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: instrumentation_manifests instrumentation_manifests_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifests
    ADD CONSTRAINT instrumentation_manifests_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: instrumentation_manifests instrumentation_manifests_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrumentation_manifests
    ADD CONSTRAINT instrumentation_manifests_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: investigations investigations_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_conversation_id_fkey FOREIGN KEY (conversation_id, organization_id) REFERENCES public.conversations(id, organization_id) ON DELETE SET NULL (conversation_id);


--
-- Name: investigations investigations_deploy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_deploy_id_fkey FOREIGN KEY (deploy_id) REFERENCES public.deploys(id) ON DELETE RESTRICT;


--
-- Name: investigations investigations_error_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_error_group_id_fkey FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE;


--
-- Name: investigations investigations_fix_pr_revision_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_fix_pr_revision_fkey FOREIGN KEY (conversation_id, fix_pr_revision_id) REFERENCES public.conversation_revisions(conversation_id, id) ON DELETE SET NULL (fix_pr_revision_id);


--
-- Name: investigations investigations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: investigations investigations_previous_investigation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_previous_investigation_id_fkey FOREIGN KEY (previous_investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL;


--
-- Name: investigations investigations_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.investigations
    ADD CONSTRAINT investigations_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: invitation invitation_inviterId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invitation
    ADD CONSTRAINT "invitation_inviterId_fkey" FOREIGN KEY ("inviterId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: invitation invitation_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invitation
    ADD CONSTRAINT "invitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: mcp_feedback mcp_feedback_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mcp_feedback
    ADD CONSTRAINT mcp_feedback_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: member member_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT "member_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: member member_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT "member_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: metric_batches metric_batches_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metric_batches
    ADD CONSTRAINT metric_batches_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: oauthAccessToken oauthAccessToken_clientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthAccessToken"
    ADD CONSTRAINT "oauthAccessToken_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES public."oauthClient"("clientId") ON DELETE CASCADE;


--
-- Name: oauthAccessToken oauthAccessToken_refreshId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthAccessToken"
    ADD CONSTRAINT "oauthAccessToken_refreshId_fkey" FOREIGN KEY ("refreshId") REFERENCES public."oauthRefreshToken"(id) ON DELETE CASCADE;


--
-- Name: oauthAccessToken oauthAccessToken_sessionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthAccessToken"
    ADD CONSTRAINT "oauthAccessToken_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES public.session(id) ON DELETE SET NULL;


--
-- Name: oauthAccessToken oauthAccessToken_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthAccessToken"
    ADD CONSTRAINT "oauthAccessToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: oauthClientResource oauthClientResource_clientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthClientResource"
    ADD CONSTRAINT "oauthClientResource_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES public."oauthClient"("clientId") ON DELETE CASCADE;


--
-- Name: oauthClientResource oauthClientResource_resourceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthClientResource"
    ADD CONSTRAINT "oauthClientResource_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES public."oauthResource"(identifier) ON DELETE CASCADE;


--
-- Name: oauthClient oauthClient_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthClient"
    ADD CONSTRAINT "oauthClient_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: oauthConsent oauthConsent_clientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthConsent"
    ADD CONSTRAINT "oauthConsent_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES public."oauthClient"("clientId") ON DELETE CASCADE;


--
-- Name: oauthConsent oauthConsent_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthConsent"
    ADD CONSTRAINT "oauthConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: oauthRefreshToken oauthRefreshToken_clientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthRefreshToken"
    ADD CONSTRAINT "oauthRefreshToken_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES public."oauthClient"("clientId") ON DELETE CASCADE;


--
-- Name: oauthRefreshToken oauthRefreshToken_sessionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthRefreshToken"
    ADD CONSTRAINT "oauthRefreshToken_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES public.session(id) ON DELETE SET NULL;


--
-- Name: oauthRefreshToken oauthRefreshToken_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."oauthRefreshToken"
    ADD CONSTRAINT "oauthRefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: occurrence_runtime_states occurrence_runtime_states_occurrence_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrence_runtime_states
    ADD CONSTRAINT occurrence_runtime_states_occurrence_id_fkey FOREIGN KEY (occurrence_id) REFERENCES public.occurrences(id) ON DELETE CASCADE;


--
-- Name: occurrence_runtime_states occurrence_runtime_states_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrence_runtime_states
    ADD CONSTRAINT occurrence_runtime_states_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: occurrence_runtime_states occurrence_runtime_states_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrence_runtime_states
    ADD CONSTRAINT occurrence_runtime_states_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: occurrences occurrences_deploy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrences
    ADD CONSTRAINT occurrences_deploy_id_fkey FOREIGN KEY (deploy_id) REFERENCES public.deploys(id) ON DELETE RESTRICT;


--
-- Name: occurrences occurrences_error_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrences
    ADD CONSTRAINT occurrences_error_group_id_fkey FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE;


--
-- Name: occurrences occurrences_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrences
    ADD CONSTRAINT occurrences_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: occurrences occurrences_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.occurrences
    ADD CONSTRAINT occurrences_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: organization_billing_settings organization_billing_settings_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_billing_settings
    ADD CONSTRAINT organization_billing_settings_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_credit_account organization_credit_account_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_credit_account
    ADD CONSTRAINT organization_credit_account_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_credit_ledger organization_credit_ledger_conversation_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_credit_ledger
    ADD CONSTRAINT organization_credit_ledger_conversation_message_id_fkey FOREIGN KEY (conversation_message_id) REFERENCES public.conversation_messages(id) ON DELETE SET NULL;


--
-- Name: organization_credit_ledger organization_credit_ledger_investigation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_credit_ledger
    ADD CONSTRAINT organization_credit_ledger_investigation_id_fkey FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL;


--
-- Name: organization_credit_ledger organization_credit_ledger_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_credit_ledger
    ADD CONSTRAINT organization_credit_ledger_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_llm_usage organization_llm_usage_conversation_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_llm_usage
    ADD CONSTRAINT organization_llm_usage_conversation_message_id_fkey FOREIGN KEY (conversation_message_id) REFERENCES public.conversation_messages(id) ON DELETE SET NULL;


--
-- Name: organization_llm_usage organization_llm_usage_investigation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_llm_usage
    ADD CONSTRAINT organization_llm_usage_investigation_id_fkey FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL;


--
-- Name: organization_llm_usage organization_llm_usage_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_llm_usage
    ADD CONSTRAINT organization_llm_usage_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_llm_usage organization_llm_usage_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_llm_usage
    ADD CONSTRAINT organization_llm_usage_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: organization_metrics_storage_invoice organization_metrics_storage_invoice_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_metrics_storage_invoice
    ADD CONSTRAINT organization_metrics_storage_invoice_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_metrics_storage organization_metrics_storage_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_metrics_storage
    ADD CONSTRAINT organization_metrics_storage_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_metrics_storage_sample organization_metrics_storage_sample_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_metrics_storage_sample
    ADD CONSTRAINT organization_metrics_storage_sample_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_plan_transition organization_plan_transition_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_plan_transition
    ADD CONSTRAINT organization_plan_transition_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_recording_period_usage organization_recording_period_usage_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_recording_period_usage
    ADD CONSTRAINT organization_recording_period_usage_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_sandbox_cleanup organization_sandbox_cleanup_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_sandbox_cleanup
    ADD CONSTRAINT organization_sandbox_cleanup_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_sandbox_usage organization_sandbox_usage_investigation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_sandbox_usage
    ADD CONSTRAINT organization_sandbox_usage_investigation_id_fkey FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL;


--
-- Name: organization_sandbox_usage organization_sandbox_usage_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_sandbox_usage
    ADD CONSTRAINT organization_sandbox_usage_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_toolkit_connection organization_toolkit_connection_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_toolkit_connection
    ADD CONSTRAINT organization_toolkit_connection_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: organization_usage_topup organization_usage_topup_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organization_usage_topup
    ADD CONSTRAINT organization_usage_topup_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: project_api_keys project_api_keys_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_api_keys
    ADD CONSTRAINT project_api_keys_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: project_dsns project_dsns_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_dsns
    ADD CONSTRAINT project_dsns_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: project_integration project_integration_github_installation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_integration
    ADD CONSTRAINT project_integration_github_installation_id_fkey FOREIGN KEY (github_installation_id) REFERENCES public.github_installations(id) ON DELETE CASCADE;


--
-- Name: project_integration project_integration_guild_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_integration
    ADD CONSTRAINT project_integration_guild_id_fkey FOREIGN KEY (guild_id) REFERENCES public.discord_guild_connections(id) ON DELETE CASCADE;


--
-- Name: project_integration project_integration_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_integration
    ADD CONSTRAINT project_integration_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: project_integration project_integration_slack_installation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_integration
    ADD CONSTRAINT project_integration_slack_installation_id_fkey FOREIGN KEY (slack_installation_id) REFERENCES public.slack_installations(id) ON DELETE CASCADE;


--
-- Name: project project_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT project_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: project_toolkit_binding project_toolkit_binding_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_toolkit_binding
    ADD CONSTRAINT project_toolkit_binding_connection_id_fkey FOREIGN KEY (organization_toolkit_connection_id) REFERENCES public.organization_toolkit_connection(id) ON DELETE CASCADE;


--
-- Name: project_toolkit_binding project_toolkit_binding_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_toolkit_binding
    ADD CONSTRAINT project_toolkit_binding_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: sdk_instances sdk_instances_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sdk_instances
    ADD CONSTRAINT sdk_instances_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: sdk_instances sdk_instances_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sdk_instances
    ADD CONSTRAINT sdk_instances_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: session session_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: slack_alert_threads slack_alert_threads_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.slack_alert_threads
    ADD CONSTRAINT slack_alert_threads_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: slack_installations slack_installations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.slack_installations
    ADD CONSTRAINT slack_installations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: source_files source_files_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.source_files
    ADD CONSTRAINT source_files_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE;


--
-- Name: source_files source_files_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.source_files
    ADD CONSTRAINT source_files_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict dbmate


--
-- Dbmate schema migrations
--

INSERT INTO public.schema_migrations (version) VALUES
    ('20260725131327'),
    ('20260725191000'),
    ('20260725192929'),
    ('20260726132500'),
    ('20260726140000'),
    ('20260726150000'),
    ('20260727120000'),
    ('20260727190000'),
    ('20260728120000'),
    ('20260728205243'),
    ('20260730100000'),
    ('20260730120000'),
    ('20260730130000'),
    ('20260731140000'),
    ('20260731180000'),
    ('20260731230000'),
    ('20260801120000'),
    ('20260801140000'),
    ('20260802150000'),
    ('20260802160000'),
    ('20260802170000'),
    ('20260803130000'),
    ('20260804120000'),
    ('20260805140000'),
    ('20260805150000'),
    ('20260806120000'),
    ('20260806130000'),
    ('20260806140000'),
    ('20260806160000'),
    ('20260810120000'),
    ('20260810120001'),
    ('20260811160000'),
    ('20260812183000'),
    ('20260812190000'),
    ('20260813100000'),
    ('20260813120000'),
    ('20260813130000'),
    ('20260814100000'),
    ('20260814140000'),
    ('20260814180000'),
    ('20260815190000'),
    ('20260815200000'),
    ('20260816120000'),
    ('20260816130000'),
    ('20260816140000'),
    ('20260816160000'),
    ('20260816170000'),
    ('20260819095315'),
    ('20260820152200'),
    ('20260821211000'),
    ('20260822124500'),
    ('20260822150000'),
    ('20260822160000'),
    ('20260822180000'),
    ('20260825090000'),
    ('20260826084704'),
    ('20260826092851'),
    ('20260826140000'),
    ('20260827142900'),
    ('20260828100000'),
    ('20260831111500'),
    ('20260901163000'),
    ('20260907140000'),
    ('20260907160000'),
    ('20260911170000'),
    ('20260911190000'),
    ('20260911200000'),
    ('20260914130000'),
    ('20260914160000'),
    ('20260919120000'),
    ('20260921170000'),
    ('20260921220000'),
    ('20260922003000'),
    ('20260922140000'),
    ('20260924120000'),
    ('20260925120000'),
    ('20260925183000'),
    ('20260926120000'),
    ('20260927120000'),
    ('20260927140000'),
    ('20260928190000'),
    ('20260928220000'),
    ('20260929120000'),
    ('20260929140000'),
    ('20260930160000'),
    ('20260930180000'),
    ('20260930190000'),
    ('20261002120000'),
    ('20261003180000'),
    ('20261003190000'),
    ('20261003200000'),
    ('20261003210000'),
    ('20261004120000'),
    ('20261004130000'),
    ('20261004140000'),
    ('20261005120000'),
    ('20261006120000'),
    ('20261006130000'),
    ('20261007120000'),
    ('20261007130000'),
    ('20261007140000'),
    ('20261009120000'),
    ('20261011221500'),
    ('20261012180000'),
    ('20261014140000'),
    ('20261016120000'),
    ('20261017120000'),
    ('20261017180000'),
    ('20261017210000'),
    ('20261017220000'),
    ('20261017230000'),
    ('20261018210000'),
    ('20261019180000'),
    ('20261019200000'),
    ('20261019210000'),
    ('20261019220000'),
    ('20261020201500'),
    ('20261021180000'),
    ('20261021200000'),
    ('20261022010000'),
    ('20261023120000'),
    ('20261023180000'),
    ('20261023190000'),
    ('20261031120000'),
    ('20261031140000'),
    ('20261101120000'),
    ('20261101160000'),
    ('20261106090000'),
    ('20261107180000'),
    ('20261108220000'),
    ('20261109180000'),
    ('20261110040000'),
    ('20261110220000'),
    ('20261113185429'),
    ('20261114140000'),
    ('20261114150000'),
    ('20261114170000'),
    ('20261114180000'),
    ('20261115120000'),
    ('20261115180000'),
    ('20261115190000'),
    ('20261115220000'),
    ('20261119120000'),
    ('20261119140000'),
    ('20261120120000'),
    ('20261120140000'),
    ('20261120150000'),
    ('20261120160000'),
    ('20261121090000'),
    ('20261121100000'),
    ('20261121120000'),
    ('20261123120000'),
    ('20261125120000'),
    ('20261125140000'),
    ('20261125150000'),
    ('20261125160000');
