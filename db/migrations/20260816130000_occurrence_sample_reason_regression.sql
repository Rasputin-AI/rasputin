-- migrate:up

ALTER TYPE public.occurrence_sample_reason ADD VALUE 'regression';

-- migrate:down
