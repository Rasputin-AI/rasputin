-- migrate:up

CREATE TYPE public.project_integration_kind AS ENUM ('github', 'slack', 'discord');

CREATE TABLE public.project_integration (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    project_id text NOT NULL,
    kind public.project_integration_kind NOT NULL,
    github_installation_id text,
    config jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT project_integration_pkey PRIMARY KEY (id),
    CONSTRAINT project_integration_project_id_kind_key UNIQUE (project_id, kind),
    CONSTRAINT project_integration_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT project_integration_github_installation_id_fkey FOREIGN KEY (github_installation_id) REFERENCES public.github_installations(id) ON DELETE CASCADE
);

CREATE INDEX project_integration_project_id_idx ON public.project_integration USING btree (project_id);
CREATE INDEX project_integration_github_installation_id_idx ON public.project_integration USING btree (github_installation_id);

INSERT INTO public.project_integration (project_id, kind, github_installation_id, config)
SELECT
    id,
    'github',
    github_installation_id,
    jsonb_strip_nulls(
        jsonb_build_object(
            'repo_full_name', github_repo_full_name,
            'root_path', github_root_path
        )
    )
FROM public.project
WHERE github_installation_id IS NOT NULL
   OR github_repo_full_name IS NOT NULL;

ALTER TABLE public.project
    DROP CONSTRAINT IF EXISTS project_github_installation_id_fkey;

DROP INDEX IF EXISTS project_github_installation_id_idx;

ALTER TABLE public.project
    DROP COLUMN IF EXISTS github_installation_id,
    DROP COLUMN IF EXISTS github_repo_full_name,
    DROP COLUMN IF EXISTS github_default_branch,
    DROP COLUMN IF EXISTS github_root_path;

-- migrate:down

ALTER TABLE public.project
    ADD COLUMN github_installation_id text,
    ADD COLUMN github_repo_full_name text,
    ADD COLUMN github_default_branch text,
    ADD COLUMN github_root_path text;

UPDATE public.project AS p
SET
    github_installation_id = pi.github_installation_id,
    github_repo_full_name = pi.config->>'repo_full_name',
    github_root_path = pi.config->>'root_path'
FROM public.project_integration AS pi
WHERE pi.project_id = p.id
  AND pi.kind = 'github';

ALTER TABLE public.project
    ADD CONSTRAINT project_github_installation_id_fkey
    FOREIGN KEY (github_installation_id) REFERENCES public.github_installations(id) ON DELETE SET NULL;

CREATE INDEX project_github_installation_id_idx ON public.project USING btree (github_installation_id);

DROP TABLE IF EXISTS public.project_integration;

DROP TYPE IF EXISTS public.project_integration_kind;
