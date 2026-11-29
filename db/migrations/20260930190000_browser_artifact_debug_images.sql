-- migrate:up

ALTER TABLE public.browser_artifacts
    ADD COLUMN debug_images jsonb;

UPDATE public.browser_artifacts
SET debug_images = COALESCE(content->'debugImages', '[]'::jsonb);

UPDATE public.browser_artifacts
SET content = content - 'debugImages';

ALTER TABLE public.browser_artifacts
    ALTER COLUMN debug_images SET DEFAULT '[]'::jsonb,
    ALTER COLUMN debug_images SET NOT NULL;

-- migrate:down

UPDATE public.browser_artifacts
SET content = content || jsonb_build_object('debugImages', debug_images);

ALTER TABLE public.browser_artifacts
    DROP COLUMN IF EXISTS debug_images;
