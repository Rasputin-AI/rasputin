-- migrate:up

TRUNCATE public.browser_artifacts;

ALTER TABLE public.browser_artifacts
    ADD COLUMN release text NOT NULL,
    ADD COLUMN schema_version integer NOT NULL;

ALTER TABLE public.browser_artifacts
    ADD CONSTRAINT browser_artifacts_schema_version_check CHECK (schema_version > 0);

-- migrate:down

ALTER TABLE public.browser_artifacts
    DROP CONSTRAINT IF EXISTS browser_artifacts_schema_version_check;

ALTER TABLE public.browser_artifacts
    DROP COLUMN IF EXISTS release,
    DROP COLUMN IF EXISTS schema_version;
