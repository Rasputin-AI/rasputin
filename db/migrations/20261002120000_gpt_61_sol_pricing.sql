-- migrate:up
--
-- Vercel AI Gateway list price for GPT-6.1 Sol via OpenAI.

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
    'openai',
    'global',
    'gpt-6.1-sol',
    'openai/gpt-6.1-sol',
    2.0000,
    10.0000,
    0.1000,
    2.5000,
    '2026-01-01T00:00:00Z'
);

-- migrate:down

DELETE FROM public.model_pricing
WHERE gateway = 'vercel'
  AND provider = 'openai'
  AND region = 'global'
  AND canonical_model = 'gpt-6.1-sol'
  AND effective_from = '2026-01-01T00:00:00Z';
