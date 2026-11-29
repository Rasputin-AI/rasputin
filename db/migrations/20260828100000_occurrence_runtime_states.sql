-- migrate:up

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
    values_dropped_by_memory_budget integer DEFAULT 0 NOT NULL,
    events_dropped_by_memory_budget integer DEFAULT 0 NOT NULL,
    state jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT occurrence_runtime_states_pkey PRIMARY KEY (occurrence_id),
    CONSTRAINT occurrence_runtime_states_capture_completeness_check
        CHECK (capture_completeness IN ('complete', 'partial')),
    CONSTRAINT occurrence_runtime_states_execution_kind_check
        CHECK (execution_kind IN ('http', 'serverless', 'job', 'scheduled', 'custom')),
    CONSTRAINT occurrence_runtime_states_nonnegative_metrics_check CHECK (
        schema_version > 0
        AND execution_duration_ms >= 0
        AND (recorder_inline_wall_time_ms IS NULL OR recorder_inline_wall_time_ms >= 0)
        AND event_count >= 0
        AND state_bytes >= 0
        AND truncated_events_dropped >= 0
        AND values_dropped_by_memory_budget >= 0
        AND events_dropped_by_memory_budget >= 0
    ),
    CONSTRAINT occurrence_runtime_states_occurrence_id_fkey
        FOREIGN KEY (occurrence_id) REFERENCES public.occurrences(id) ON DELETE CASCADE,
    CONSTRAINT occurrence_runtime_states_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT occurrence_runtime_states_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX occurrence_runtime_states_project_created_at_idx
    ON public.occurrence_runtime_states USING btree (project_id, created_at DESC);
CREATE INDEX occurrence_runtime_states_organization_id_idx
    ON public.occurrence_runtime_states USING btree (organization_id);

INSERT INTO public.occurrence_runtime_states (
    occurrence_id,
    organization_id,
    project_id,
    schema_version,
    execution_id,
    execution_kind,
    execution_duration_ms,
    recorder_inline_wall_time_ms,
    event_count,
    state_bytes,
    events_truncated,
    truncated_events_dropped,
    capture_completeness,
    capture_reason,
    values_dropped_by_memory_budget,
    events_dropped_by_memory_budget,
    state,
    created_at
)
SELECT
    id,
    organization_id,
    project_id,
    CASE
        WHEN jsonb_typeof(runtime_state -> 'version') = 'number'
            THEN (runtime_state ->> 'version')::integer
        ELSE 1
    END,
    COALESCE(NULLIF(runtime_state ->> 'executionId', ''), id),
    CASE
        WHEN runtime_state #>> '{execution,kind}' IN ('http', 'serverless', 'job', 'scheduled', 'custom')
            THEN runtime_state #>> '{execution,kind}'
        ELSE 'custom'
    END,
    CASE
        WHEN jsonb_typeof(runtime_state -> 'durationMs') = 'number'
            THEN (runtime_state ->> 'durationMs')::double precision
        ELSE 0
    END,
    CASE
        WHEN jsonb_typeof(runtime_state #> '{recorder,inlineWallTimeMs}') = 'number'
            THEN (runtime_state #>> '{recorder,inlineWallTimeMs}')::double precision
        ELSE NULL
    END,
    CASE
        WHEN jsonb_typeof(runtime_state -> 'events') = 'array'
            THEN jsonb_array_length(runtime_state -> 'events')
        ELSE 0
    END,
    octet_length(runtime_state::text),
    runtime_state ? 'truncated',
    CASE
        WHEN jsonb_typeof(runtime_state #> '{truncated,eventsDropped}') = 'number'
            THEN (runtime_state #>> '{truncated,eventsDropped}')::integer
        ELSE 0
    END,
    CASE WHEN runtime_state ? 'capture' THEN 'partial' ELSE 'complete' END,
    runtime_state #>> '{capture,reason}',
    CASE
        WHEN jsonb_typeof(runtime_state #> '{capture,valuesDropped}') = 'number'
            THEN (runtime_state #>> '{capture,valuesDropped}')::integer
        ELSE 0
    END,
    CASE
        WHEN jsonb_typeof(runtime_state #> '{capture,eventsDropped}') = 'number'
            THEN (runtime_state #>> '{capture,eventsDropped}')::integer
        ELSE 0
    END,
    runtime_state,
    created_at
FROM public.occurrences
WHERE runtime_state IS NOT NULL;

-- Keep occurrences.runtime_state during the expand phase of this migration. Older application
-- instances may still write it during a rolling deploy; the new read path treats it as a fallback.
-- Remove it in a later contract migration after every production instance uses the new table.

-- migrate:down

UPDATE public.occurrences AS occurrence
SET runtime_state = stored_state.state
FROM public.occurrence_runtime_states AS stored_state
WHERE stored_state.occurrence_id = occurrence.id;

DROP TABLE IF EXISTS public.occurrence_runtime_states;
