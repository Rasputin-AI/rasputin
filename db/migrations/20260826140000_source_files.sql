-- migrate:up

CREATE TABLE public.source_files (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    path text NOT NULL,
    content text,
    fetched_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT source_files_pkey PRIMARY KEY (id),
    CONSTRAINT source_files_project_release_path_key
        UNIQUE (project_id, release, path),
    CONSTRAINT source_files_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT source_files_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX source_files_expires_at_idx
    ON public.source_files USING btree (expires_at);
CREATE INDEX source_files_organization_id_idx
    ON public.source_files USING btree (organization_id);

-- migrate:down

DROP TABLE IF EXISTS public.source_files;
