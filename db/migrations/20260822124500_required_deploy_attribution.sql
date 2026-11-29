-- migrate:up

ALTER TABLE public.occurrences
    ALTER COLUMN deploy_id SET NOT NULL,
    ALTER COLUMN release SET NOT NULL;

ALTER TABLE public.error_groups
    ALTER COLUMN first_deploy_id SET NOT NULL;

ALTER TABLE public.investigations
    ALTER COLUMN deploy_id SET NOT NULL;

ALTER TABLE public.occurrences
    DROP CONSTRAINT occurrences_deploy_id_fkey,
    ADD CONSTRAINT occurrences_deploy_id_fkey
        FOREIGN KEY (deploy_id) REFERENCES public.deploys(id) ON DELETE RESTRICT;

ALTER TABLE public.error_groups
    DROP CONSTRAINT error_groups_first_deploy_id_fkey,
    ADD CONSTRAINT error_groups_first_deploy_id_fkey
        FOREIGN KEY (first_deploy_id) REFERENCES public.deploys(id) ON DELETE RESTRICT;

ALTER TABLE public.investigations
    DROP CONSTRAINT investigations_deploy_id_fkey,
    ADD CONSTRAINT investigations_deploy_id_fkey
        FOREIGN KEY (deploy_id) REFERENCES public.deploys(id) ON DELETE RESTRICT;

-- migrate:down

ALTER TABLE public.investigations
    DROP CONSTRAINT investigations_deploy_id_fkey,
    ADD CONSTRAINT investigations_deploy_id_fkey
        FOREIGN KEY (deploy_id) REFERENCES public.deploys(id) ON DELETE SET NULL;

ALTER TABLE public.error_groups
    DROP CONSTRAINT error_groups_first_deploy_id_fkey,
    ADD CONSTRAINT error_groups_first_deploy_id_fkey
        FOREIGN KEY (first_deploy_id) REFERENCES public.deploys(id) ON DELETE SET NULL;

ALTER TABLE public.occurrences
    DROP CONSTRAINT occurrences_deploy_id_fkey,
    ADD CONSTRAINT occurrences_deploy_id_fkey
        FOREIGN KEY (deploy_id) REFERENCES public.deploys(id) ON DELETE SET NULL;

ALTER TABLE public.investigations
    ALTER COLUMN deploy_id DROP NOT NULL;

ALTER TABLE public.error_groups
    ALTER COLUMN first_deploy_id DROP NOT NULL;

ALTER TABLE public.occurrences
    ALTER COLUMN deploy_id DROP NOT NULL,
    ALTER COLUMN release DROP NOT NULL;
