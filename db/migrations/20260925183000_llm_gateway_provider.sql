-- migrate:up

ALTER TABLE public.model_pricing
    ADD COLUMN gateway text;

ALTER TABLE public.organization_llm_usage
    ADD COLUMN gateway text;

DROP INDEX IF EXISTS public.model_pricing_lookup_idx;
DROP INDEX IF EXISTS public.model_pricing_one_active_idx;
DROP INDEX IF EXISTS public.model_pricing_provider_model_lookup_idx;
DROP INDEX IF EXISTS public.organization_llm_usage_pricing_join_idx;

UPDATE public.model_pricing
SET
    gateway = provider,
    provider = CASE
        WHEN provider = 'bedrock' THEN 'anthropic'
        WHEN provider = 'vercel' AND canonical_model = 'deepseek-v4.1-flash' THEN 'morph'
        WHEN provider = 'vercel' AND canonical_model = 'jev' THEN 'typesafe'
        ELSE provider
    END;

UPDATE public.organization_llm_usage
SET
    gateway = provider,
    provider = CASE
        WHEN provider = 'bedrock' THEN 'anthropic'
        WHEN provider = 'vercel' AND canonical_model = 'deepseek-v4.1-flash' THEN 'morph'
        WHEN provider = 'vercel' AND canonical_model = 'jev' THEN 'typesafe'
        ELSE provider
    END;

ALTER TABLE public.model_pricing
    ALTER COLUMN gateway SET NOT NULL;

ALTER TABLE public.organization_llm_usage
    ALTER COLUMN gateway SET NOT NULL;

CREATE INDEX model_pricing_lookup_idx
    ON public.model_pricing (gateway, provider, region, canonical_model, effective_from DESC);

CREATE UNIQUE INDEX model_pricing_one_active_idx
    ON public.model_pricing (gateway, provider, region, canonical_model)
    WHERE (effective_to IS NULL);

CREATE INDEX model_pricing_provider_model_lookup_idx
    ON public.model_pricing (gateway, provider, region, provider_model_id, effective_from DESC);

CREATE INDEX organization_llm_usage_pricing_join_idx
    ON public.organization_llm_usage (gateway, provider, region, canonical_model, created_at);

-- migrate:down

DROP INDEX IF EXISTS public.model_pricing_lookup_idx;
DROP INDEX IF EXISTS public.model_pricing_one_active_idx;
DROP INDEX IF EXISTS public.model_pricing_provider_model_lookup_idx;
DROP INDEX IF EXISTS public.organization_llm_usage_pricing_join_idx;

UPDATE public.model_pricing
SET provider = gateway;

UPDATE public.organization_llm_usage
SET provider = gateway;

ALTER TABLE public.model_pricing
    DROP COLUMN gateway;

ALTER TABLE public.organization_llm_usage
    DROP COLUMN gateway;

CREATE INDEX model_pricing_lookup_idx
    ON public.model_pricing (provider, region, canonical_model, effective_from DESC);

CREATE UNIQUE INDEX model_pricing_one_active_idx
    ON public.model_pricing (provider, region, canonical_model)
    WHERE (effective_to IS NULL);

CREATE INDEX model_pricing_provider_model_lookup_idx
    ON public.model_pricing (provider, region, provider_model_id, effective_from DESC);

CREATE INDEX organization_llm_usage_pricing_join_idx
    ON public.organization_llm_usage (provider, region, canonical_model, created_at);
