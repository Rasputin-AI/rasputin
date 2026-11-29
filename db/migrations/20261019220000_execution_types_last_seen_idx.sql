-- migrate:up

CREATE INDEX IF NOT EXISTS execution_types_last_seen_idx
    ON public.execution_types (last_seen_at);

-- migrate:down

DROP INDEX IF EXISTS public.execution_types_last_seen_idx;
