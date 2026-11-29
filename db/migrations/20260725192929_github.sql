-- migrate:up

CREATE TYPE public.github_account_type AS ENUM ('Organization', 'User');

CREATE TABLE public.github_installations (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    installation_id bigint NOT NULL,
    account_login text NOT NULL,
    account_type public.github_account_type NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT github_installations_pkey PRIMARY KEY (id),
    CONSTRAINT github_installations_organization_id_key UNIQUE (organization_id),
    CONSTRAINT github_installations_installation_id_key UNIQUE (installation_id),
    CONSTRAINT github_installations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE
);

CREATE INDEX github_installations_organization_id_idx ON public.github_installations USING btree (organization_id);

ALTER TABLE public.project
    ADD COLUMN github_repo_full_name text,
    ADD COLUMN github_default_branch text,
    ADD COLUMN github_root_path text;

-- migrate:down

ALTER TABLE public.project
    DROP COLUMN IF EXISTS github_root_path,
    DROP COLUMN IF EXISTS github_default_branch,
    DROP COLUMN IF EXISTS github_repo_full_name;

DROP TABLE IF EXISTS public.github_installations;

DROP TYPE IF EXISTS public.github_account_type;
