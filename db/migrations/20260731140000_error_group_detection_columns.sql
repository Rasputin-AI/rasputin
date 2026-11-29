-- migrate:up

CREATE TYPE public.error_group_classification AS ENUM ('valid', 'noise');
CREATE TYPE public.error_group_severity AS ENUM ('critical', 'normal', 'low');

ALTER TABLE public.error_groups
    ADD COLUMN coarse_fingerprint text,
    ADD COLUMN merged_into_id text REFERENCES public.error_groups(id) ON DELETE SET NULL,
    ADD COLUMN classification public.error_group_classification,
    ADD COLUMN severity public.error_group_severity,
    ADD COLUMN triage_reasoning text,
    ADD COLUMN triaged_at timestamp with time zone,
    ADD COLUMN digested_at timestamp with time zone;

CREATE INDEX error_groups_project_id_coarse_fingerprint_idx
    ON public.error_groups (project_id, coarse_fingerprint);

CREATE INDEX error_groups_untriaged_idx
    ON public.error_groups (project_id, first_seen_at)
    WHERE triaged_at IS NULL AND merged_into_id IS NULL;

ALTER TABLE public.investigations
    ADD COLUMN scope text NOT NULL DEFAULT 'error_group',
    ADD COLUMN related_error_group_ids text[] NOT NULL DEFAULT '{}'::text[];

-- migrate:down

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS related_error_group_ids,
    DROP COLUMN IF EXISTS scope;

DROP INDEX IF EXISTS public.error_groups_untriaged_idx;
DROP INDEX IF EXISTS public.error_groups_project_id_coarse_fingerprint_idx;

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS digested_at,
    DROP COLUMN IF EXISTS triaged_at,
    DROP COLUMN IF EXISTS triage_reasoning,
    DROP COLUMN IF EXISTS severity,
    DROP COLUMN IF EXISTS classification,
    DROP COLUMN IF EXISTS merged_into_id,
    DROP COLUMN IF EXISTS coarse_fingerprint;

DROP TYPE IF EXISTS public.error_group_severity;
DROP TYPE IF EXISTS public.error_group_classification;
