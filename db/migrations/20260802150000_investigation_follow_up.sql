-- migrate:up

ALTER TYPE public.investigation_trigger ADD VALUE 'follow_up';

ALTER TABLE public.investigations
    ADD COLUMN follow_up_of text REFERENCES public.investigations(id) ON DELETE SET NULL;

-- migrate:down

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS follow_up_of;