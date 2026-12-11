-- migrate:up

ALTER TABLE public.repo_scans ADD COLUMN logo_url text;

-- migrate:down

ALTER TABLE public.repo_scans DROP COLUMN logo_url;
