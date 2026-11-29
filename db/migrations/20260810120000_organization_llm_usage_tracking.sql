-- migrate:up

CREATE TYPE public.organization_llm_usage_kind AS ENUM ('triage', 'investigation');

CREATE TABLE public.model_pricing (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    provider text NOT NULL,
    region text NOT NULL,
    canonical_model text NOT NULL,
    provider_model_id text NOT NULL,
    input_per_mtok numeric(12, 4) NOT NULL,
    output_per_mtok numeric(12, 4) NOT NULL,
    cache_read_per_mtok numeric(12, 4) NOT NULL DEFAULT 0,
    cache_write_per_mtok numeric(12, 4) NOT NULL DEFAULT 0,
    effective_from timestamp with time zone NOT NULL,
    effective_to timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT model_pricing_pkey PRIMARY KEY (id)
);

CREATE INDEX model_pricing_lookup_idx
    ON public.model_pricing (provider, region, canonical_model, effective_from DESC);

CREATE INDEX model_pricing_provider_model_lookup_idx
    ON public.model_pricing (provider, region, provider_model_id, effective_from DESC);

CREATE UNIQUE INDEX model_pricing_one_active_idx
    ON public.model_pricing (provider, region, canonical_model)
    WHERE effective_to IS NULL;

CREATE TABLE public.organization_llm_usage (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    investigation_id text,
    usage_kind public.organization_llm_usage_kind NOT NULL,
    provider text NOT NULL,
    region text NOT NULL,
    canonical_model text NOT NULL,
    provider_model_id text NOT NULL,
    agent_version text,
    input_tokens integer NOT NULL DEFAULT 0,
    output_tokens integer NOT NULL DEFAULT 0,
    cache_read_tokens integer NOT NULL DEFAULT 0,
    cache_write_tokens integer NOT NULL DEFAULT 0,
    request_count integer NOT NULL DEFAULT 1,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT organization_llm_usage_pkey PRIMARY KEY (id),
    CONSTRAINT organization_llm_usage_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_llm_usage_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT organization_llm_usage_investigation_id_fkey
        FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL
);

CREATE INDEX organization_llm_usage_org_created_idx
    ON public.organization_llm_usage (organization_id, created_at);

CREATE INDEX organization_llm_usage_investigation_idx
    ON public.organization_llm_usage (investigation_id);

CREATE INDEX organization_llm_usage_pricing_join_idx
    ON public.organization_llm_usage (provider, region, canonical_model, created_at);

-- migrate:down

DROP INDEX IF EXISTS public.organization_llm_usage_pricing_join_idx;
DROP INDEX IF EXISTS public.organization_llm_usage_investigation_idx;
DROP INDEX IF EXISTS public.organization_llm_usage_org_created_idx;

DROP TABLE IF EXISTS public.organization_llm_usage;

DROP INDEX IF EXISTS public.model_pricing_one_active_idx;
DROP INDEX IF EXISTS public.model_pricing_provider_model_lookup_idx;
DROP INDEX IF EXISTS public.model_pricing_lookup_idx;

DROP TABLE IF EXISTS public.model_pricing;

DROP TYPE IF EXISTS public.organization_llm_usage_kind;
