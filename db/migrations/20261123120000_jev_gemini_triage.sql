-- migrate:up

ALTER TABLE public.error_groups DROP COLUMN triage_reasoning;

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
    'google',
    'global',
    'gemini-2.5-flash',
    'google/gemini-2.5-flash',
    0.3000,
    2.5000,
    0.0300,
    0.0000,
    '2026-01-01T00:00:00Z'
);

-- migrate:down

DELETE FROM public.model_pricing
WHERE gateway = 'vercel'
  AND provider = 'google'
  AND region = 'global'
  AND canonical_model = 'gemini-2.5-flash'
  AND effective_from = '2026-01-01T00:00:00Z';

ALTER TABLE public.error_groups ADD COLUMN triage_reasoning text;
