-- migrate:up

ALTER TABLE public.project DROP COLUMN IF EXISTS error_grouping_mode;
DROP TYPE IF EXISTS public.error_grouping_mode;

-- migrate:down

CREATE TYPE public.error_grouping_mode AS ENUM (
    'fingerprint',
    'semantic'
);

ALTER TABLE public.project
    ADD COLUMN error_grouping_mode public.error_grouping_mode
        DEFAULT 'semantic'::public.error_grouping_mode NOT NULL;
