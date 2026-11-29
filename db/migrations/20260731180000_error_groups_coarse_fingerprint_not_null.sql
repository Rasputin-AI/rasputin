-- migrate:up

ALTER TABLE public.error_groups
    ALTER COLUMN coarse_fingerprint SET NOT NULL;

-- migrate:down

ALTER TABLE public.error_groups
    ALTER COLUMN coarse_fingerprint DROP NOT NULL;
