-- migrate:up

CREATE UNIQUE INDEX investigations_one_active_per_deploy_idx
    ON public.investigations (deploy_id)
    WHERE deploy_id IS NOT NULL AND status IN ('pending', 'running');

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS scope;

-- migrate:down

ALTER TABLE public.investigations
    ADD COLUMN scope text NOT NULL DEFAULT 'error_group';

DROP INDEX IF EXISTS public.investigations_one_active_per_deploy_idx;
