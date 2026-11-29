-- migrate:up

ALTER TABLE public.instrumentation_manifests
    ADD COLUMN verification_status text;

ALTER TABLE public.browser_artifacts
    ADD COLUMN verification_status text;

UPDATE public.instrumentation_manifests
SET verification_status = content->'verification'->>'status';

UPDATE public.browser_artifacts
SET verification_status = content->'verification'->>'status';

-- migrate:down

ALTER TABLE public.instrumentation_manifests
    DROP COLUMN IF EXISTS verification_status;

ALTER TABLE public.browser_artifacts
    DROP COLUMN IF EXISTS verification_status;
