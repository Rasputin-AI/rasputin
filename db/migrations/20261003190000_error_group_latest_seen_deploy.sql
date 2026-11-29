-- migrate:up

-- Updated by the occurrence counter, including unsampled events and SDK summaries.
ALTER TABLE public.error_groups
	ADD COLUMN latest_seen_deploy_at timestamp with time zone;

-- migrate:down

ALTER TABLE public.error_groups
	DROP COLUMN latest_seen_deploy_at;
