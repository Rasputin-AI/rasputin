-- migrate:up

UPDATE public.error_groups
SET resolution_state = 'open'
WHERE resolution_state IN ('fix_proposed', 'fix_merged');

ALTER TABLE public.error_groups
    DROP CONSTRAINT IF EXISTS error_groups_resolved_requires_investigation;

CREATE TYPE public.resolution_state_new AS ENUM (
    'open',
    'ignored',
    'resolved'
);

ALTER TABLE public.error_groups
    ALTER COLUMN resolution_state DROP DEFAULT;

ALTER TABLE public.error_groups
    ALTER COLUMN resolution_state TYPE public.resolution_state_new
    USING resolution_state::text::public.resolution_state_new;

DROP TYPE public.resolution_state;

ALTER TYPE public.resolution_state_new RENAME TO resolution_state;

ALTER TABLE public.error_groups
    ALTER COLUMN resolution_state SET DEFAULT 'open'::public.resolution_state;

ALTER TABLE public.error_groups
    ADD CONSTRAINT error_groups_resolved_requires_investigation
    CHECK ((resolution_state <> 'resolved') OR (resolved_by_investigation_id IS NOT NULL));

-- migrate:down

ALTER TABLE public.error_groups
    DROP CONSTRAINT IF EXISTS error_groups_resolved_requires_investigation;

CREATE TYPE public.resolution_state_old AS ENUM (
    'open',
    'ignored',
    'fix_proposed',
    'fix_merged',
    'resolved'
);

ALTER TABLE public.error_groups
    ALTER COLUMN resolution_state DROP DEFAULT;

ALTER TABLE public.error_groups
    ALTER COLUMN resolution_state TYPE public.resolution_state_old
    USING resolution_state::text::public.resolution_state_old;

DROP TYPE public.resolution_state;

ALTER TYPE public.resolution_state_old RENAME TO resolution_state;

ALTER TABLE public.error_groups
    ALTER COLUMN resolution_state SET DEFAULT 'open'::public.resolution_state;

ALTER TABLE public.error_groups
    ADD CONSTRAINT error_groups_resolved_requires_investigation
    CHECK ((resolution_state <> 'resolved') OR (resolved_by_investigation_id IS NOT NULL));
