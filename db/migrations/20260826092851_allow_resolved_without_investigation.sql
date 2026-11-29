-- migrate:up

ALTER TABLE public.error_groups
    DROP CONSTRAINT IF EXISTS error_groups_resolved_requires_investigation;

-- migrate:down

UPDATE public.error_groups
SET resolved_by_investigation_id = (
    SELECT i.id
    FROM public.investigations AS i
    WHERE i.error_group_id = error_groups.id
    ORDER BY i.created_at DESC
    LIMIT 1
)
WHERE resolution_state = 'resolved'
  AND resolved_by_investigation_id IS NULL;

DELETE FROM public.error_groups
WHERE resolution_state = 'resolved'
  AND resolved_by_investigation_id IS NULL;

ALTER TABLE public.error_groups
    ADD CONSTRAINT error_groups_resolved_requires_investigation
    CHECK ((resolution_state <> 'resolved') OR (resolved_by_investigation_id IS NOT NULL));
