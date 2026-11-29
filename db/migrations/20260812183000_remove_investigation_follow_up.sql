-- migrate:up

UPDATE public.investigations
SET trigger_reason = 'new_fingerprint'
WHERE trigger_reason = 'follow_up';

ALTER TABLE public.investigations
    DROP CONSTRAINT IF EXISTS investigations_follow_up_of_fkey;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS follow_up_of;

CREATE TYPE public.investigation_trigger_new AS ENUM (
    'new_fingerprint',
    'volume_spike',
    'regression',
    'regression_mismatch'
);

ALTER TABLE public.investigations
    ALTER COLUMN trigger_reason TYPE public.investigation_trigger_new
    USING trigger_reason::text::public.investigation_trigger_new;

DROP TYPE public.investigation_trigger;

ALTER TYPE public.investigation_trigger_new RENAME TO investigation_trigger;

-- migrate:down

CREATE TYPE public.investigation_trigger_old AS ENUM (
    'new_fingerprint',
    'volume_spike',
    'regression',
    'regression_mismatch',
    'follow_up'
);

ALTER TABLE public.investigations
    ALTER COLUMN trigger_reason TYPE public.investigation_trigger_old
    USING trigger_reason::text::public.investigation_trigger_old;

DROP TYPE public.investigation_trigger;

ALTER TYPE public.investigation_trigger_old RENAME TO investigation_trigger;

ALTER TABLE public.investigations
    ADD COLUMN follow_up_of text REFERENCES public.investigations(id) ON DELETE SET NULL;
