-- migrate:up

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS related_error_group_ids;

DROP INDEX IF EXISTS public.investigations_one_active_per_deploy_idx;

DROP TABLE IF EXISTS public.investigation_covered_groups;

-- migrate:down

CREATE TABLE public.investigation_covered_groups (
    investigation_id text NOT NULL REFERENCES public.investigations(id) ON DELETE CASCADE,
    error_group_id text NOT NULL REFERENCES public.error_groups(id) ON DELETE CASCADE,
    organization_id text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (investigation_id, error_group_id)
);

CREATE INDEX investigation_covered_groups_group_idx
    ON public.investigation_covered_groups (error_group_id);

CREATE UNIQUE INDEX investigations_one_active_per_deploy_idx
    ON public.investigations USING btree (deploy_id)
    WHERE ((deploy_id IS NOT NULL) AND (status = ANY (ARRAY[
        'pending'::public.investigation_status,
        'running'::public.investigation_status
    ])));

ALTER TABLE public.investigations
    ADD COLUMN related_error_group_ids jsonb DEFAULT '[]'::jsonb NOT NULL;
