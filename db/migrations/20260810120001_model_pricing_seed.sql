-- migrate:up
--
-- Bedrock pricing for eu-central-1. cache_write_per_mtok uses 5-minute ephemeral cache
-- write rates. effective_from predates any usage so historical rows join correctly.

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
) VALUES
    (
        'bedrock',
        'eu-central-1',
        'claude-haiku-4.5',
        'anthropic.claude-haiku-4-5-20251001-v1:0',
        1.0000,
        5.0000,
        0.1000,
        1.2500,
        '2026-01-01T00:00:00Z'
    ),
    (
        'bedrock',
        'eu-central-1',
        'claude-sonnet-4.6',
        'arn:aws:bedrock:eu-central-1:415989668022:application-inference-profile/awixjc647guw',
        3.0000,
        15.0000,
        0.3000,
        3.7500,
        '2026-01-01T00:00:00Z'
    );

-- migrate:down

DELETE FROM public.model_pricing
WHERE provider = 'bedrock'
  AND region = 'eu-central-1'
  AND canonical_model IN ('claude-haiku-4.5', 'claude-sonnet-4.6')
  AND effective_from = '2026-01-01T00:00:00Z';
