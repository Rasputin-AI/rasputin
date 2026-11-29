-- migrate:up

ALTER TABLE public.organization_metrics_storage_invoice
    ADD COLUMN stripe_invoice_id text;

ALTER TABLE public.organization_metrics_storage_invoice
    ADD CONSTRAINT organization_metrics_storage_invoice_stripe_invoice_id_check
        CHECK (stripe_invoice_id IS NULL OR length(stripe_invoice_id) > 0);

-- migrate:down

ALTER TABLE public.organization_metrics_storage_invoice
    DROP CONSTRAINT IF EXISTS organization_metrics_storage_invoice_stripe_invoice_id_check;

ALTER TABLE public.organization_metrics_storage_invoice
    DROP COLUMN IF EXISTS stripe_invoice_id;
