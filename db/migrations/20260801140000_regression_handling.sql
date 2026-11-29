-- migrate:up

ALTER TYPE public.investigation_trigger ADD VALUE 'regression';
ALTER TYPE public.investigation_trigger ADD VALUE 'regression_mismatch';

ALTER TABLE public.error_groups
    ADD COLUMN message_template text NOT NULL,
    ADD COLUMN regressed_at timestamp with time zone,
    ADD COLUMN regressed_in_deploy_id text REFERENCES public.deploys(id) ON DELETE SET NULL;

CREATE INDEX error_groups_regressed_at_idx
    ON public.error_groups (regressed_at)
    WHERE regressed_at IS NOT NULL;

-- migrate:down

DROP INDEX IF EXISTS public.error_groups_regressed_at_idx;

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS regressed_in_deploy_id,
    DROP COLUMN IF EXISTS regressed_at,
    DROP COLUMN IF EXISTS message_template;