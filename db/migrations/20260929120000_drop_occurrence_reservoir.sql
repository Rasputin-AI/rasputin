-- migrate:up

DELETE FROM public.occurrences
WHERE sample_reason = 'reservoir';

CREATE TYPE public.occurrence_sample_reason_new AS ENUM (
    'first_n',
    'dimension_change',
    'regression'
);

ALTER TABLE public.occurrences
    ALTER COLUMN sample_reason TYPE public.occurrence_sample_reason_new
    USING sample_reason::text::public.occurrence_sample_reason_new;

DROP TYPE public.occurrence_sample_reason;

ALTER TYPE public.occurrence_sample_reason_new RENAME TO occurrence_sample_reason;

-- migrate:down

CREATE TYPE public.occurrence_sample_reason_old AS ENUM (
    'first_n',
    'reservoir',
    'dimension_change',
    'regression'
);

ALTER TABLE public.occurrences
    ALTER COLUMN sample_reason TYPE public.occurrence_sample_reason_old
    USING sample_reason::text::public.occurrence_sample_reason_old;

DROP TYPE public.occurrence_sample_reason;

ALTER TYPE public.occurrence_sample_reason_old RENAME TO occurrence_sample_reason;
