-- migrate:up

DROP INDEX IF EXISTS public.occurrences_expires_at_idx;

ALTER TABLE public.occurrences DROP COLUMN IF EXISTS expires_at;

-- migrate:down

ALTER TABLE public.occurrences
    ADD COLUMN expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '7 days');

CREATE INDEX occurrences_expires_at_idx
    ON public.occurrences USING btree (expires_at);
