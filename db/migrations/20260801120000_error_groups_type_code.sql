-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN error_type text NOT NULL DEFAULT 'Error',
    ADD COLUMN error_code text;

ALTER TABLE public.error_groups
    ALTER COLUMN error_type DROP DEFAULT;

-- migrate:down

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS error_code,
    DROP COLUMN IF EXISTS error_type;
