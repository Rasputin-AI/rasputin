-- migrate:up

CREATE INDEX IF NOT EXISTS execution_recordings_created_at_idx
    ON public.execution_recordings (created_at);

CREATE INDEX IF NOT EXISTS sdk_instances_last_seen_idx
    ON public.sdk_instances (last_seen_at);

-- migrate:down

DROP INDEX IF EXISTS public.execution_recordings_created_at_idx;
DROP INDEX IF EXISTS public.sdk_instances_last_seen_idx;
