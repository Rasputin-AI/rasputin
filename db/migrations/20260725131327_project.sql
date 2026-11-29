-- migrate:up

CREATE TABLE public.project (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    name text NOT NULL,
    api_key_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT project_pkey PRIMARY KEY (id),
    CONSTRAINT project_api_key_hash_key UNIQUE (api_key_hash),
    CONSTRAINT project_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE
);

CREATE INDEX project_organization_id_idx ON public.project USING btree (organization_id);

-- migrate:down

DROP TABLE IF EXISTS public.project;
