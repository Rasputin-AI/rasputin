-- migrate:up

ALTER TABLE public.project_api_keys
    ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'server',
    ADD COLUMN IF NOT EXISTS allowed_origins text[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS revoked_at timestamp with time zone;

ALTER TABLE public.project_api_keys
    DROP CONSTRAINT IF EXISTS project_api_keys_kind_check;

ALTER TABLE public.project_api_keys
    ADD CONSTRAINT project_api_keys_kind_check CHECK (kind IN ('server', 'browser'));

ALTER TABLE public.occurrence_runtime_states
    DROP CONSTRAINT IF EXISTS occurrence_runtime_states_execution_kind_check;

ALTER TABLE public.occurrence_runtime_states
    ADD CONSTRAINT occurrence_runtime_states_execution_kind_check
        CHECK (execution_kind IN (
            'http',
            'serverless',
            'job',
            'scheduled',
            'custom',
            'interaction',
            'detached'
        ));

CREATE TABLE public.browser_artifacts (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    build_id text NOT NULL,
    content_hash text NOT NULL,
    content jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT browser_artifacts_pkey PRIMARY KEY (id),
    CONSTRAINT browser_artifacts_project_build_key UNIQUE (project_id, build_id),
    CONSTRAINT browser_artifacts_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT browser_artifacts_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX browser_artifacts_organization_id_idx
    ON public.browser_artifacts USING btree (organization_id);

-- migrate:down

DROP TABLE IF EXISTS public.browser_artifacts;

ALTER TABLE public.occurrence_runtime_states
    DROP CONSTRAINT IF EXISTS occurrence_runtime_states_execution_kind_check;

ALTER TABLE public.occurrence_runtime_states
    ADD CONSTRAINT occurrence_runtime_states_execution_kind_check
        CHECK (execution_kind IN ('http', 'serverless', 'job', 'scheduled', 'custom'));

ALTER TABLE public.project_api_keys
    DROP CONSTRAINT IF EXISTS project_api_keys_kind_check;

ALTER TABLE public.project_api_keys
    DROP COLUMN IF EXISTS kind,
    DROP COLUMN IF EXISTS allowed_origins,
    DROP COLUMN IF EXISTS revoked_at;
