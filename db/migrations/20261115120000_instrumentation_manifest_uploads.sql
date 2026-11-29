-- migrate:up

CREATE TABLE public.instrumentation_manifest_uploads (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    fingerprint text NOT NULL,
    status text NOT NULL,
    upload_token_hash text,
    reserved_until timestamp with time zone,
    manifest_id text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT instrumentation_manifest_uploads_pkey PRIMARY KEY (id),
    CONSTRAINT instrumentation_manifest_uploads_fingerprint_key
        UNIQUE (project_id, release, fingerprint),
    CONSTRAINT instrumentation_manifest_uploads_status_shape_check
        CHECK (
            (
                status = 'pending'
                AND upload_token_hash IS NOT NULL
                AND reserved_until IS NOT NULL
                AND manifest_id IS NULL
            )
            OR (
                status = 'stored'
                AND upload_token_hash IS NULL
                AND reserved_until IS NULL
                AND manifest_id IS NOT NULL
            )
        ),
    CONSTRAINT instrumentation_manifest_uploads_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT instrumentation_manifest_uploads_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT instrumentation_manifest_uploads_manifest_id_fkey
        FOREIGN KEY (manifest_id) REFERENCES public.instrumentation_manifests(id) ON DELETE CASCADE
);

CREATE INDEX instrumentation_manifest_uploads_manifest_id_idx
    ON public.instrumentation_manifest_uploads (manifest_id);

CREATE INDEX instrumentation_manifest_uploads_organization_id_idx
    ON public.instrumentation_manifest_uploads (organization_id);

-- migrate:down

DROP TABLE IF EXISTS public.instrumentation_manifest_uploads;
