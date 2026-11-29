-- migrate:up

CREATE TYPE public.fix_state AS ENUM ('none', 'proposed', 'merged', 'deployed');

CREATE TYPE public.resolved_via AS ENUM ('ancestry', 'marker', 'pr_ref', 'silence', 'manual');

CREATE TYPE public.resolution_state AS ENUM (
    'open',
    'ignored',
    'fix_proposed',
    'fix_merged',
    'resolved'
);

ALTER TABLE public.investigations
    ADD COLUMN fix_state public.fix_state NOT NULL DEFAULT 'none',
    ADD COLUMN fix_pr_number integer,
    ADD COLUMN fix_pr_merge_sha text,
    ADD COLUMN fix_resolved_via public.resolved_via,
    ADD COLUMN fix_resolved_in_deploy_id text REFERENCES public.deploys(id) ON DELETE SET NULL,
    ADD COLUMN fix_resolved_at timestamp with time zone;

CREATE TABLE public.investigation_covered_groups (
    investigation_id text NOT NULL REFERENCES public.investigations(id) ON DELETE CASCADE,
    error_group_id text NOT NULL REFERENCES public.error_groups(id) ON DELETE CASCADE,
    organization_id text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (investigation_id, error_group_id)
);

CREATE INDEX investigation_covered_groups_group_idx
    ON public.investigation_covered_groups (error_group_id);

ALTER TABLE public.error_groups
    ADD COLUMN resolution_state public.resolution_state,
    ADD COLUMN resolved_by_investigation_id text REFERENCES public.investigations(id) ON DELETE SET NULL,
    ADD COLUMN resolved_in_deploy_id text REFERENCES public.deploys(id) ON DELETE SET NULL,
    ADD COLUMN resolved_via public.resolved_via;

UPDATE public.error_groups
SET resolution_state = CASE status
    WHEN 'open'::public.error_group_status THEN 'open'::public.resolution_state
    WHEN 'resolved'::public.error_group_status THEN 'resolved'::public.resolution_state
    WHEN 'ignored'::public.error_group_status THEN 'ignored'::public.resolution_state
END;

ALTER TABLE public.error_groups
    ALTER COLUMN resolution_state SET NOT NULL,
    ALTER COLUMN resolution_state SET DEFAULT 'open'::public.resolution_state;

DROP INDEX IF EXISTS public.error_groups_project_id_status_idx;

ALTER TABLE public.error_groups
    DROP COLUMN status;

DROP TYPE public.error_group_status;

CREATE INDEX error_groups_project_id_resolution_state_idx
    ON public.error_groups (project_id, resolution_state);

-- migrate:down

DROP INDEX IF EXISTS public.error_groups_project_id_resolution_state_idx;

CREATE TYPE public.error_group_status AS ENUM ('open', 'resolved', 'ignored');

ALTER TABLE public.error_groups
    ADD COLUMN status public.error_group_status;

UPDATE public.error_groups
SET status = CASE resolution_state
    WHEN 'open'::public.resolution_state THEN 'open'::public.error_group_status
    WHEN 'resolved'::public.resolution_state THEN 'resolved'::public.error_group_status
    WHEN 'ignored'::public.resolution_state THEN 'ignored'::public.error_group_status
    WHEN 'fix_proposed'::public.resolution_state THEN 'open'::public.error_group_status
    WHEN 'fix_merged'::public.resolution_state THEN 'open'::public.error_group_status
END;

ALTER TABLE public.error_groups
    ALTER COLUMN status SET NOT NULL,
    ALTER COLUMN status SET DEFAULT 'open'::public.error_group_status;

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS resolved_via,
    DROP COLUMN IF EXISTS resolved_in_deploy_id,
    DROP COLUMN IF EXISTS resolved_by_investigation_id,
    DROP COLUMN IF EXISTS resolution_state;

CREATE INDEX error_groups_project_id_status_idx
    ON public.error_groups (project_id, status);

DROP INDEX IF EXISTS public.investigation_covered_groups_group_idx;

DROP TABLE IF EXISTS public.investigation_covered_groups;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS fix_resolved_at,
    DROP COLUMN IF EXISTS fix_resolved_in_deploy_id,
    DROP COLUMN IF EXISTS fix_resolved_via,
    DROP COLUMN IF EXISTS fix_pr_merge_sha,
    DROP COLUMN IF EXISTS fix_pr_number,
    DROP COLUMN IF EXISTS fix_state;

DROP TYPE IF EXISTS public.resolution_state;
DROP TYPE IF EXISTS public.resolved_via;
DROP TYPE IF EXISTS public.fix_state;
