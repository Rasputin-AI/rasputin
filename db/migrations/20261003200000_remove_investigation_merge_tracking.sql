-- migrate:up

ALTER TABLE public.investigations
    DROP COLUMN fix_pr_merge_sha,
    DROP COLUMN last_containment_checked_deploy_id,
    ALTER COLUMN fix_state DROP DEFAULT;

ALTER TYPE public.fix_state RENAME TO fix_state_with_merge;
CREATE TYPE public.fix_state AS ENUM ('none', 'proposed', 'deployed');

-- Previously merged PRs remain eligible for marker-based deployment detection.
ALTER TABLE public.investigations
    ALTER COLUMN fix_state TYPE public.fix_state
    USING (CASE WHEN fix_state::text = 'merged' THEN 'proposed' ELSE fix_state::text END)::public.fix_state,
    ALTER COLUMN fix_state SET DEFAULT 'none'::public.fix_state;

DROP TYPE public.fix_state_with_merge;

-- migrate:down

ALTER TABLE public.investigations ALTER COLUMN fix_state DROP DEFAULT;
ALTER TYPE public.fix_state RENAME TO fix_state_without_merge;
CREATE TYPE public.fix_state AS ENUM ('none', 'proposed', 'merged', 'deployed');

ALTER TABLE public.investigations
    ALTER COLUMN fix_state TYPE public.fix_state USING fix_state::text::public.fix_state,
    ALTER COLUMN fix_state SET DEFAULT 'none'::public.fix_state,
    ADD COLUMN fix_pr_merge_sha text,
    ADD COLUMN last_containment_checked_deploy_id text REFERENCES public.deploys(id) ON DELETE SET NULL;

DROP TYPE public.fix_state_without_merge;
