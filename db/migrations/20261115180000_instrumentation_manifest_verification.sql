-- migrate:up

ALTER TABLE public.instrumentation_manifests
    ADD COLUMN verification jsonb;

UPDATE public.instrumentation_manifests
SET verification = content->'verification';

-- migrate:down

ALTER TABLE public.instrumentation_manifests
    DROP COLUMN IF EXISTS verification;
