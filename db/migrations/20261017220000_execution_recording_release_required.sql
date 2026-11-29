-- migrate:up

DELETE FROM public.execution_recordings
WHERE release IS NULL OR btrim(release) = '';

ALTER TABLE public.execution_recordings
    ALTER COLUMN release SET NOT NULL;

DELETE FROM public.sdk_instances
WHERE release IS NULL OR btrim(release) = '';

ALTER TABLE public.sdk_instances
    ALTER COLUMN release SET NOT NULL;

-- migrate:down

ALTER TABLE public.execution_recordings
    ALTER COLUMN release DROP NOT NULL;

ALTER TABLE public.sdk_instances
    ALTER COLUMN release DROP NOT NULL;
