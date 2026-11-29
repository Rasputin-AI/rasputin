-- migrate:up

ALTER TABLE public.investigations
    ADD COLUMN claim_generation integer NOT NULL DEFAULT 0;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS claimed_by;

-- migrate:down

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS claim_generation;

ALTER TABLE public.investigations
    ADD COLUMN claimed_by text;
