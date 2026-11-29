-- migrate:up

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS digested_at;

-- migrate:down

ALTER TABLE public.error_groups
    ADD COLUMN digested_at timestamp with time zone;
