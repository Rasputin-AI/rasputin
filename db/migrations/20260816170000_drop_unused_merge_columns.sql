-- migrate:up

DROP INDEX IF EXISTS public.error_groups_untriaged_idx;
DROP INDEX IF EXISTS public.error_groups_project_id_coarse_fingerprint_idx;

ALTER TABLE public.error_groups
    DROP CONSTRAINT IF EXISTS error_groups_merged_into_id_fkey;

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS merged_into_id,
    DROP COLUMN IF EXISTS coarse_fingerprint,
    DROP COLUMN IF EXISTS canonical_input;

CREATE INDEX error_groups_untriaged_idx
    ON public.error_groups (project_id, first_seen_at)
    WHERE triaged_at IS NULL;

CREATE INDEX error_groups_spike_active_idx
    ON public.error_groups (last_seen_at DESC)
    WHERE classification = 'valid'
      AND resolution_state = 'open';

-- migrate:down

DROP INDEX IF EXISTS public.error_groups_spike_active_idx;
DROP INDEX IF EXISTS public.error_groups_untriaged_idx;

ALTER TABLE public.error_groups
    ADD COLUMN canonical_input text,
    ADD COLUMN coarse_fingerprint text,
    ADD COLUMN merged_into_id text;

UPDATE public.error_groups
    SET coarse_fingerprint = fingerprint
    WHERE coarse_fingerprint IS NULL;

ALTER TABLE public.error_groups
    ALTER COLUMN coarse_fingerprint SET NOT NULL;

ALTER TABLE ONLY public.error_groups
    ADD CONSTRAINT error_groups_merged_into_id_fkey
    FOREIGN KEY (merged_into_id) REFERENCES public.error_groups(id) ON DELETE SET NULL;

CREATE INDEX error_groups_project_id_coarse_fingerprint_idx
    ON public.error_groups (project_id, coarse_fingerprint);

CREATE INDEX error_groups_untriaged_idx
    ON public.error_groups (project_id, first_seen_at)
    WHERE triaged_at IS NULL AND merged_into_id IS NULL;
