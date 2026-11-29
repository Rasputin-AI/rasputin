-- migrate:up

CREATE TYPE public.frame_resolution AS ENUM ('exact', 'none');

ALTER TABLE public.occurrences
    ADD COLUMN resolution public.frame_resolution;

-- migrate:down

ALTER TABLE public.occurrences
    DROP COLUMN resolution;

DROP TYPE public.frame_resolution;
