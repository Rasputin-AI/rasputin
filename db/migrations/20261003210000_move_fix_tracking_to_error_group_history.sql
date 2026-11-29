-- migrate:up

-- Rebuild the enum so the new event can be used in this same transaction.
ALTER TYPE public.error_group_event_type RENAME TO error_group_event_type_before_fix_history;
CREATE TYPE public.error_group_event_type AS ENUM ('triaged', 'resolved', 'reopened', 'spike_notified', 'fix_deployed');
ALTER TABLE public.error_group_events
    ALTER COLUMN type TYPE public.error_group_event_type
    USING type::text::public.error_group_event_type;
DROP TYPE public.error_group_event_type_before_fix_history;

-- Preserve existing delivery records before removing the investigation columns.
-- The old columns did not distinguish a shipped fix from a successful fix.
INSERT INTO public.error_group_events (organization_id, error_group_id, investigation_id, type, payload, created_at)
SELECT i.organization_id, i.error_group_id, i.id, 'fix_deployed',
    jsonb_build_object('via', i.fix_resolved_via, 'deploy_id', i.fix_resolved_in_deploy_id, 'still_occurring', NULL),
    i.fix_resolved_at
FROM public.investigations i
WHERE i.fix_resolved_in_deploy_id IS NOT NULL
    AND i.fix_resolved_at IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM public.error_group_events e
        WHERE e.investigation_id = i.id AND e.type = 'fix_deployed'
    );

ALTER TABLE public.investigations
    DROP COLUMN fix_state,
    DROP COLUMN fix_resolved_via,
    DROP COLUMN fix_resolved_in_deploy_id,
    DROP COLUMN fix_resolved_at;
DROP TYPE public.fix_state;

-- migrate:down

CREATE TYPE public.fix_state AS ENUM ('none', 'proposed', 'deployed');
ALTER TABLE public.investigations
    ADD COLUMN fix_state public.fix_state NOT NULL DEFAULT 'none',
    ADD COLUMN fix_resolved_via public.resolved_via,
    ADD COLUMN fix_resolved_in_deploy_id text REFERENCES public.deploys(id) ON DELETE SET NULL,
    ADD COLUMN fix_resolved_at timestamptz;

UPDATE public.investigations SET fix_state = 'proposed' WHERE fix_pr_number IS NOT NULL;
UPDATE public.investigations i
SET fix_state = 'deployed',
    fix_resolved_via = (e.payload->>'via')::public.resolved_via,
    fix_resolved_in_deploy_id = d.id,
    fix_resolved_at = e.created_at
FROM public.error_group_events e
LEFT JOIN public.deploys d ON d.id = e.payload->>'deploy_id'
WHERE e.type = 'fix_deployed' AND e.investigation_id = i.id;

DELETE FROM public.error_group_events WHERE type = 'fix_deployed';
ALTER TYPE public.error_group_event_type RENAME TO error_group_event_type_with_fix_history;
CREATE TYPE public.error_group_event_type AS ENUM ('triaged', 'resolved', 'reopened', 'spike_notified');
ALTER TABLE public.error_group_events
    ALTER COLUMN type TYPE public.error_group_event_type
    USING type::text::public.error_group_event_type;
DROP TYPE public.error_group_event_type_with_fix_history;
