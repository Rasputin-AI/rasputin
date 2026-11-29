-- migrate:up

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS routing_attempt_count;

-- migrate:down

ALTER TABLE public.error_groups
    ADD COLUMN routing_attempt_count integer NOT NULL DEFAULT 0;
