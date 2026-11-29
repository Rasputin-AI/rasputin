-- migrate:up
ALTER TABLE public.error_groups DROP COLUMN investigation_limit_reached_at;

-- migrate:down
ALTER TABLE public.error_groups ADD COLUMN investigation_limit_reached_at timestamptz;
