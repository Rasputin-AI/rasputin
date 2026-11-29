-- migrate:up

DELETE FROM public.error_group_events WHERE type = 'spike_notified';

ALTER TYPE public.error_group_event_type RENAME TO error_group_event_type_with_spike;
CREATE TYPE public.error_group_event_type AS ENUM ('triaged', 'resolved', 'reopened', 'fix_deployed');
ALTER TABLE public.error_group_events
    ALTER COLUMN type TYPE public.error_group_event_type
    USING type::text::public.error_group_event_type;
DROP TYPE public.error_group_event_type_with_spike;

ALTER TABLE public.error_groups
    DROP COLUMN last_spike_notified_at,
    DROP COLUMN window_counts;

DROP INDEX IF EXISTS public.error_groups_spike_active_idx;

-- migrate:down

CREATE INDEX error_groups_spike_active_idx
    ON public.error_groups (last_seen_at DESC)
    WHERE classification = 'valid'
      AND resolution_state = 'open';

ALTER TABLE public.error_groups
    ADD COLUMN window_counts jsonb DEFAULT '{}'::jsonb NOT NULL,
    ADD COLUMN last_spike_notified_at timestamp with time zone;

ALTER TYPE public.error_group_event_type RENAME TO error_group_event_type_without_spike;
CREATE TYPE public.error_group_event_type AS ENUM ('triaged', 'resolved', 'reopened', 'spike_notified', 'fix_deployed');
ALTER TABLE public.error_group_events
    ALTER COLUMN type TYPE public.error_group_event_type
    USING type::text::public.error_group_event_type;
DROP TYPE public.error_group_event_type_without_spike;
