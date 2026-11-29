-- migrate:up

ALTER TABLE public.github_installations
    DROP COLUMN account_login,
    DROP COLUMN account_type;

DROP TYPE public.github_account_type;

-- migrate:down

CREATE TYPE public.github_account_type AS ENUM ('Organization', 'User');

ALTER TABLE public.github_installations
    ADD COLUMN account_login text,
    ADD COLUMN account_type public.github_account_type;

UPDATE public.github_installations
SET
    account_login = 'unknown',
    account_type = 'User'
WHERE account_login IS NULL;

ALTER TABLE public.github_installations
    ALTER COLUMN account_login SET NOT NULL,
    ALTER COLUMN account_type SET NOT NULL;
