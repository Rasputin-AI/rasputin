-- migrate:up

ALTER TABLE public.browser_artifacts
    ADD COLUMN verification jsonb;

UPDATE public.browser_artifacts
SET verification = content->'verification';

UPDATE public.instrumentation_manifests
SET content = content - 'schema_version' - 'verification';

UPDATE public.browser_artifacts
SET content = content - 'schema_version' - 'buildId' - 'verification';

-- migrate:down

UPDATE public.instrumentation_manifests
SET content = jsonb_strip_nulls(
    content || jsonb_build_object(
        'schema_version', schema_version,
        'verification', verification
    )
);

UPDATE public.browser_artifacts
SET content = jsonb_strip_nulls(
    content || jsonb_build_object(
        'schema_version', schema_version,
        'buildId', build_id,
        'verification', verification
    )
);

ALTER TABLE public.browser_artifacts
    DROP COLUMN IF EXISTS verification;
