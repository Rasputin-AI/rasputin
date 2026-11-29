-- migrate:up

WITH deleted_client AS (
    DELETE FROM public.occurrences
    WHERE origin = 'client'
    RETURNING error_group_id
)
DELETE FROM public.error_groups eg
WHERE eg.id IN (SELECT error_group_id FROM deleted_client)
  -- Data-modifying CTEs share one snapshot; deleted client rows are still visible here.
  AND NOT EXISTS (
    SELECT 1 FROM public.occurrences o
    WHERE o.error_group_id = eg.id
      AND o.origin <> 'client'
  );

DROP TABLE IF EXISTS public.browser_artifacts;

-- migrate:down

CREATE TABLE public.browser_artifacts (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    build_id text NOT NULL,
    content_hash text NOT NULL,
    content jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    release text NOT NULL,
    schema_version integer NOT NULL,
    path_index jsonb DEFAULT '{"paths": {}}'::jsonb NOT NULL,
    debug_images jsonb DEFAULT '[]'::jsonb NOT NULL,
    verification_status text,
    verification jsonb,
    CONSTRAINT browser_artifacts_pkey PRIMARY KEY (id),
    CONSTRAINT browser_artifacts_project_build_key UNIQUE (project_id, build_id),
    CONSTRAINT browser_artifacts_schema_version_check CHECK ((schema_version > 0)),
    CONSTRAINT browser_artifacts_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT browser_artifacts_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX browser_artifacts_organization_id_idx
    ON public.browser_artifacts USING btree (organization_id);
