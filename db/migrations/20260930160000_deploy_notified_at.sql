-- migrate:up

ALTER TABLE public.deploys
    ADD COLUMN notified_at timestamp with time zone;

-- Existing rows already had their chance to alert. Only new inserts stay null.
UPDATE public.deploys SET notified_at = created_at WHERE notified_at IS NULL;

CREATE INDEX deploys_unalerted_idx
    ON public.deploys (first_seen_at)
    WHERE notified_at IS NULL;

-- migrate:down

DROP INDEX IF EXISTS public.deploys_unalerted_idx;

ALTER TABLE public.deploys DROP COLUMN IF EXISTS notified_at;
