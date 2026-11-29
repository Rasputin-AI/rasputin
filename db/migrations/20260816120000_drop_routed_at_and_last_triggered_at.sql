-- migrate:up

DROP INDEX IF EXISTS public.error_groups_unrouted_valid_idx;

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS routed_at,
    DROP COLUMN IF EXISTS last_triggered_at;

-- migrate:down

ALTER TABLE public.error_groups
    ADD COLUMN last_triggered_at timestamp with time zone,
    ADD COLUMN routed_at timestamp with time zone;

CREATE INDEX error_groups_unrouted_valid_idx
    ON public.error_groups (project_id, first_seen_at)
    WHERE classification = 'valid'
      AND routed_at IS NULL
      AND merged_into_id IS NULL;
