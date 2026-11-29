-- migrate:up

ALTER TABLE public.execution_recordings
    ALTER COLUMN duration_ms TYPE double precision;

-- migrate:down

ALTER TABLE public.execution_recordings
    ALTER COLUMN duration_ms TYPE integer USING round(duration_ms)::integer;
