-- migrate:up

ALTER TABLE public.execution_recordings
    ADD COLUMN kind text,
    ADD COLUMN request_method text,
    ADD COLUMN request_status integer,
    ADD COLUMN duration_ms integer;

UPDATE public.execution_recordings
SET
    kind = CASE
        WHEN state->'execution'->>'kind' IN (
            'http',
            'serverless',
            'job',
            'scheduled',
            'custom',
            'interaction',
            'detached'
        ) THEN state->'execution'->>'kind'
        ELSE 'custom'
    END,
    request_method = NULLIF(btrim(state->'execution'->'request'->>'method'), ''),
    request_status = CASE
        WHEN (state->'execution'->'request'->>'status') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN round((state->'execution'->'request'->>'status')::numeric)::integer
        ELSE NULL
    END,
    duration_ms = CASE
        WHEN (state->>'durationMs') ~ '^-?[0-9]+(\.[0-9]+)?$'
            THEN round((state->>'durationMs')::numeric)::integer
        ELSE NULL
    END;

ALTER TABLE public.execution_recordings
    ALTER COLUMN kind SET NOT NULL,
    ADD CONSTRAINT execution_recordings_kind_check
        CHECK (kind IN (
            'http',
            'serverless',
            'job',
            'scheduled',
            'custom',
            'interaction',
            'detached'
        )),
    ADD CONSTRAINT execution_recordings_list_metrics_check
        CHECK (
            (request_status IS NULL OR request_status >= 0)
            AND (duration_ms IS NULL OR duration_ms >= 0)
        );

-- migrate:down

ALTER TABLE public.execution_recordings
    DROP CONSTRAINT IF EXISTS execution_recordings_list_metrics_check,
    DROP CONSTRAINT IF EXISTS execution_recordings_kind_check,
    DROP COLUMN IF EXISTS kind,
    DROP COLUMN IF EXISTS request_method,
    DROP COLUMN IF EXISTS request_status,
    DROP COLUMN IF EXISTS duration_ms;
