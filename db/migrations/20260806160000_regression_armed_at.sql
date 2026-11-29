-- migrate:up

ALTER TABLE public.error_groups
ADD COLUMN regression_armed_at timestamp with time zone;

-- migrate:down

ALTER TABLE public.error_groups
DROP COLUMN IF EXISTS regression_armed_at;
