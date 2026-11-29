-- migrate:up

ALTER TABLE public.project
    DROP COLUMN IF EXISTS deactivated_at;

-- migrate:down

ALTER TABLE public.project
    ADD COLUMN deactivated_at timestamptz;
