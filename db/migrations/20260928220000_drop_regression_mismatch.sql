-- migrate:up

UPDATE public.investigations
SET trigger_reason = 'regression'
WHERE trigger_reason = 'regression_mismatch';

ALTER TABLE public.error_groups DROP COLUMN IF EXISTS message_template;

CREATE TYPE public.investigation_trigger_new AS ENUM (
    'new_fingerprint',
    'regression'
);

ALTER TABLE public.investigations
    ALTER COLUMN trigger_reason TYPE public.investigation_trigger_new
    USING trigger_reason::text::public.investigation_trigger_new;

DROP TYPE public.investigation_trigger;

ALTER TYPE public.investigation_trigger_new RENAME TO investigation_trigger;

-- migrate:down

CREATE TYPE public.investigation_trigger_old AS ENUM (
    'new_fingerprint',
    'regression',
    'regression_mismatch'
);

ALTER TABLE public.investigations
    ALTER COLUMN trigger_reason TYPE public.investigation_trigger_old
    USING trigger_reason::text::public.investigation_trigger_old;

DROP TYPE public.investigation_trigger;

ALTER TYPE public.investigation_trigger_old RENAME TO investigation_trigger;

ALTER TABLE public.error_groups
    ADD COLUMN message_template text NOT NULL DEFAULT '';
