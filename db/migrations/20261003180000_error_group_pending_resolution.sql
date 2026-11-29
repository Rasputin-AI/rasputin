-- migrate:up

CREATE TYPE public.pending_resolution_type AS ENUM ('commit', 'next_deploy');

ALTER TABLE public.error_groups
	ADD COLUMN pending_resolution_type public.pending_resolution_type,
	ADD COLUMN pending_resolution_commit_sha text,
	ADD COLUMN pending_resolution_requested_at timestamp with time zone;

ALTER TABLE public.error_groups
	ADD CONSTRAINT error_groups_pending_resolution_fields_check CHECK (
		(
			pending_resolution_type IS NULL
			AND pending_resolution_commit_sha IS NULL
			AND pending_resolution_requested_at IS NULL
		)
		OR (
			pending_resolution_type IS NOT NULL
			AND pending_resolution_requested_at IS NOT NULL
			AND (
				(
					pending_resolution_type = 'commit'
					AND pending_resolution_commit_sha IS NOT NULL
				)
				OR (
					pending_resolution_type = 'next_deploy'
					AND pending_resolution_commit_sha IS NULL
				)
			)
		)
	);

-- migrate:down

ALTER TABLE public.error_groups
	DROP CONSTRAINT IF EXISTS error_groups_pending_resolution_fields_check;

ALTER TABLE public.error_groups
	DROP COLUMN IF EXISTS pending_resolution_requested_at,
	DROP COLUMN IF EXISTS pending_resolution_commit_sha,
	DROP COLUMN IF EXISTS pending_resolution_type;

DROP TYPE IF EXISTS public.pending_resolution_type;
