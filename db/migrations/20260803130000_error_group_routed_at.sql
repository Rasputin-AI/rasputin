-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN routed_at timestamp with time zone,
    ADD COLUMN routing_attempt_count integer NOT NULL DEFAULT 0;

CREATE INDEX error_groups_unrouted_valid_idx
    ON public.error_groups (project_id, first_seen_at)
    WHERE classification = 'valid'
      AND routed_at IS NULL
      AND merged_into_id IS NULL;

-- Groups already dispositioned via investigation keep routed_at set so they are not re-queued.
UPDATE public.error_groups
SET routed_at = last_triggered_at
WHERE last_triggered_at IS NOT NULL;

-- migrate:down

DROP INDEX IF EXISTS public.error_groups_unrouted_valid_idx;

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS routing_attempt_count,
    DROP COLUMN IF EXISTS routed_at;
