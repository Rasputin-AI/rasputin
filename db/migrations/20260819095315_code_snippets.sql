-- migrate:up

CREATE TABLE public.code_snippets (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    path text NOT NULL,
    target_line integer NOT NULL,
    start_line integer NOT NULL,
    end_line integer NOT NULL,
    content text,
    fetched_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT code_snippets_pkey PRIMARY KEY (id),
    CONSTRAINT code_snippets_project_release_path_line_key
        UNIQUE (project_id, release, path, target_line),
    CONSTRAINT code_snippets_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT code_snippets_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX code_snippets_expires_at_idx
    ON public.code_snippets USING btree (expires_at);
CREATE INDEX code_snippets_organization_id_idx
    ON public.code_snippets USING btree (organization_id);

-- migrate:down

DROP TABLE IF EXISTS public.code_snippets;
