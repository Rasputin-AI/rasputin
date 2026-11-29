-- migrate:up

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
    'jev',
    'typesafe-ai/jev',
    0.0420,
    0.0000,
    0.0000,
    0.0000,
    '2026-01-01T00:00:00Z'
);

-- migrate:down

DELETE FROM public.model_pricing
WHERE provider = 'vercel'
  AND region = 'global'
  AND canonical_model = 'jev'
  AND effective_from = '2026-01-01T00:00:00Z';
