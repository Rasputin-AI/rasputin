-- migrate:up

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS feedback,
    DROP COLUMN IF EXISTS feedback_at;

DROP TYPE IF EXISTS public.investigation_feedback;

-- migrate:down

CREATE TYPE public.investigation_feedback AS ENUM (
    'helpful',
    'unhelpful'
);

ALTER TABLE public.investigations
    ADD COLUMN IF NOT EXISTS feedback public.investigation_feedback,
    ADD COLUMN IF NOT EXISTS feedback_at timestamp with time zone;
