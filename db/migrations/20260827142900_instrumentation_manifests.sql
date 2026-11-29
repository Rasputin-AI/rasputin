-- migrate:up

CREATE TABLE public.instrumentation_manifests (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    content jsonb NOT NULL,
    schema_version integer NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT instrumentation_manifests_pkey PRIMARY KEY (id),
    CONSTRAINT instrumentation_manifests_project_release_key
        UNIQUE (project_id, release),
    CONSTRAINT instrumentation_manifests_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT instrumentation_manifests_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX instrumentation_manifests_updated_at_idx
    ON public.instrumentation_manifests USING btree (updated_at);
CREATE INDEX instrumentation_manifests_organization_id_idx
    ON public.instrumentation_manifests USING btree (organization_id);

-- migrate:down

DROP TABLE IF EXISTS public.instrumentation_manifests;
