-- migrate:up

CREATE TYPE public.remediation_type AS ENUM ('code_fix', 'operational', 'external', 'transient');

ALTER TABLE public.investigations
    ADD COLUMN remediation_type public.remediation_type;

-- migrate:down

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS remediation_type;

DROP TYPE IF EXISTS public.remediation_type;
