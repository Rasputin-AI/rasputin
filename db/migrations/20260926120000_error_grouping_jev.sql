-- migrate:up

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TYPE public.error_grouping_mode AS ENUM (
    'fingerprint',
    'semantic'
);

ALTER TABLE public.project
    ADD COLUMN error_grouping_mode public.error_grouping_mode NOT NULL DEFAULT 'fingerprint';

ALTER TYPE public.organization_llm_usage_kind ADD VALUE IF NOT EXISTS 'ingest_embedding';
ALTER TYPE public.organization_llm_usage_kind ADD VALUE IF NOT EXISTS 'ingest_grouping';

CREATE TABLE public.error_group_search_docs (
    error_group_id text NOT NULL,
    project_id text NOT NULL,
    description text NOT NULL,
    description_hash text NOT NULL,
    embedding vector(1536) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE ONLY public.error_group_search_docs
    ADD CONSTRAINT error_group_search_docs_pkey PRIMARY KEY (error_group_id);

ALTER TABLE ONLY public.error_group_search_docs
    ADD CONSTRAINT error_group_search_docs_error_group_id_fkey
    FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.error_group_search_docs
    ADD CONSTRAINT error_group_search_docs_project_id_fkey
    FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;

CREATE INDEX error_group_search_docs_project_id_idx
    ON public.error_group_search_docs (project_id);

ALTER TABLE ONLY public.error_group_search_docs
    ADD CONSTRAINT error_group_search_docs_project_id_description_hash_key
    UNIQUE (project_id, description_hash);

CREATE TABLE public.error_group_refs (
    grouping_ref uuid NOT NULL,
    error_group_id text NOT NULL,
    project_id text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE ONLY public.error_group_refs
    ADD CONSTRAINT error_group_refs_pkey PRIMARY KEY (grouping_ref);

ALTER TABLE ONLY public.error_group_refs
    ADD CONSTRAINT error_group_refs_error_group_id_fkey
    FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.error_group_refs
    ADD CONSTRAINT error_group_refs_project_id_fkey
    FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;

CREATE INDEX error_group_refs_error_group_id_idx
    ON public.error_group_refs (error_group_id);

CREATE INDEX error_group_refs_project_expires_at_idx
    ON public.error_group_refs (project_id, expires_at);

CREATE INDEX error_groups_empty_created_at_idx
    ON public.error_groups (project_id, created_at)
    WHERE (occurrence_count = 0);

INSERT INTO public.model_pricing (
    gateway,
    provider,
    region,
    canonical_model,
    provider_model_id,
    input_per_mtok,
    output_per_mtok,
    cache_read_per_mtok,
    cache_write_per_mtok,
    effective_from
) VALUES (
    'vercel',
    'azure',
    'global',
    'text-embedding-3-small',
    'azure/text-embedding-3-small',
    0.0200,
    0.0000,
    0.0000,
    0.0000,
    '2026-01-01T00:00:00Z'
);

-- migrate:down

DELETE FROM public.model_pricing
WHERE gateway = 'vercel'
  AND provider = 'azure'
  AND region = 'global'
  AND canonical_model = 'text-embedding-3-small'
  AND effective_from = '2026-01-01T00:00:00Z';

DROP INDEX IF EXISTS public.error_groups_empty_created_at_idx;

DROP TABLE IF EXISTS public.error_group_refs;
DROP TABLE IF EXISTS public.error_group_search_docs;

ALTER TABLE public.project DROP COLUMN IF EXISTS error_grouping_mode;

DROP TYPE IF EXISTS public.error_grouping_mode;

-- Enum values ingest_embedding / ingest_grouping cannot be removed.
