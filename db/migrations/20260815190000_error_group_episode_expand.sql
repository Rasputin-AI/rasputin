-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN last_spike_notified_at timestamp with time zone;

ALTER TABLE public.investigations
    ADD COLUMN previous_investigation_id text REFERENCES public.investigations(id) ON DELETE SET NULL,
    ADD COLUMN headline text,
    ADD COLUMN message text;

CREATE TYPE public.error_group_event_type AS ENUM (
    'triaged',
    'resolved',
    'reopened',
    'spike_notified'
);

CREATE TABLE public.error_group_events (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL REFERENCES public.organization(id) ON DELETE CASCADE,
    error_group_id text NOT NULL REFERENCES public.error_groups(id) ON DELETE CASCADE,
    investigation_id text REFERENCES public.investigations(id) ON DELETE SET NULL,
    type public.error_group_event_type NOT NULL,
    payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT error_group_events_pkey PRIMARY KEY (id)
);

CREATE INDEX error_group_events_group_created_idx
    ON public.error_group_events (error_group_id, created_at DESC);

UPDATE public.error_groups
SET
    resolution_state = 'open',
    resolved_at = NULL,
    resolved_via = NULL,
    resolved_in_deploy_id = NULL
WHERE resolution_state = 'resolved'
  AND resolved_by_investigation_id IS NULL;

ALTER TABLE public.error_groups
    ADD CONSTRAINT error_groups_resolved_requires_investigation
    CHECK ((resolution_state <> 'resolved') OR (resolved_by_investigation_id IS NOT NULL));

-- migrate:down

ALTER TABLE public.error_groups
    DROP CONSTRAINT IF EXISTS error_groups_resolved_requires_investigation;

DROP INDEX IF EXISTS public.error_group_events_group_created_idx;

DROP TABLE IF EXISTS public.error_group_events;

DROP TYPE IF EXISTS public.error_group_event_type;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS message,
    DROP COLUMN IF EXISTS headline,
    DROP COLUMN IF EXISTS previous_investigation_id;

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS last_spike_notified_at;
