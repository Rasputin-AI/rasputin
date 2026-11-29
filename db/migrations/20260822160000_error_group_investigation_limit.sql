-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN investigation_limit_reached_at timestamp with time zone;

-- migrate:down

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS investigation_limit_reached_at;
