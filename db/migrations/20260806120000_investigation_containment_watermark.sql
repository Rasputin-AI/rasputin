-- migrate:up

ALTER TABLE public.investigations
    ADD COLUMN last_containment_checked_deploy_id text
    REFERENCES public.deploys(id) ON DELETE SET NULL;

-- migrate:down

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS last_containment_checked_deploy_id;
