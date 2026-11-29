-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN canonical_input text;

-- migrate:down

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS canonical_input;
