-- migrate:up

-- Invoice closed periods from the spend limit in force when sampled, not today's setting.

ALTER TABLE public.organization_metrics_storage_sample
    ADD COLUMN spend_limit_usd numeric(12, 4);

ALTER TABLE public.organization_metrics_storage_sample
    ADD CONSTRAINT organization_metrics_storage_sample_spend_limit_check
        CHECK (spend_limit_usd IS NULL OR spend_limit_usd >= 0);

UPDATE public.organization_metrics_storage_sample AS sample
SET spend_limit_usd = settings.metrics_storage_spend_limit_usd
FROM public.organization_billing_settings AS settings
WHERE settings.organization_id = sample.organization_id;

-- migrate:down

ALTER TABLE public.organization_metrics_storage_sample
    DROP CONSTRAINT IF EXISTS organization_metrics_storage_sample_spend_limit_check;

ALTER TABLE public.organization_metrics_storage_sample
    DROP COLUMN IF EXISTS spend_limit_usd;
