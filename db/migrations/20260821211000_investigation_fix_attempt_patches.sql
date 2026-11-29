-- migrate:up

ALTER TABLE public.investigation_fix_attempts
    ADD COLUMN patches jsonb NOT NULL DEFAULT '[]'::jsonb;

-- migrate:down

ALTER TABLE public.investigation_fix_attempts
    DROP COLUMN patches;
