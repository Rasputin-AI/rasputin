-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN headline text;

-- migrate:down

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS headline;
