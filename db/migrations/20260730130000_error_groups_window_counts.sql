-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN window_counts jsonb NOT NULL DEFAULT '{}'::jsonb;

-- migrate:down

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS window_counts;
