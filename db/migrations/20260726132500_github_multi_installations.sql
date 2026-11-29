-- migrate:up

ALTER TABLE public.github_installations
    DROP CONSTRAINT IF EXISTS github_installations_organization_id_key;

ALTER TABLE public.github_installations
    ADD CONSTRAINT github_installations_organization_id_installation_id_key
    UNIQUE (organization_id, installation_id);

ALTER TABLE public.project
    ADD COLUMN github_installation_id text;

ALTER TABLE public.project
    ADD CONSTRAINT project_github_installation_id_fkey
    FOREIGN KEY (github_installation_id) REFERENCES public.github_installations(id) ON DELETE SET NULL;

CREATE INDEX project_github_installation_id_idx ON public.project USING btree (github_installation_id);

-- migrate:down

DROP INDEX IF EXISTS project_github_installation_id_idx;

ALTER TABLE public.project
    DROP CONSTRAINT IF EXISTS project_github_installation_id_fkey;

ALTER TABLE public.project
    DROP COLUMN IF EXISTS github_installation_id;

ALTER TABLE public.github_installations
    DROP CONSTRAINT IF EXISTS github_installations_organization_id_installation_id_key;

ALTER TABLE public.github_installations
    ADD CONSTRAINT github_installations_organization_id_key UNIQUE (organization_id);
