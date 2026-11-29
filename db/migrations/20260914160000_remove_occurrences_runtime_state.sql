-- migrate:up

ALTER TABLE public.occurrences
    DROP COLUMN IF EXISTS runtime_state;

-- migrate:down

ALTER TABLE public.occurrences
    ADD COLUMN runtime_state jsonb;
