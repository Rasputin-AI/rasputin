-- migrate:up
--
-- Vercel AI Gateway list price for DeepSeek V4.1 Flash. Cache write is not billed.

INSERT INTO public.model_pricing (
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
    'global',
    'deepseek-v4.1-flash',
    'deepseek/deepseek-v4.1-flash',
    0.1500,
    0.6000,
    0.0030,
    0.0000,
    '2026-01-01T00:00:00Z'
);

-- migrate:down

DELETE FROM public.model_pricing
WHERE provider = 'vercel'
  AND region = 'global'
  AND canonical_model = 'deepseek-v4.1-flash'
  AND effective_from = '2026-01-01T00:00:00Z';
