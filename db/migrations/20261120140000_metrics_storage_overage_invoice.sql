-- migrate:up

CREATE TABLE public.organization_metrics_storage_invoice (
    organization_id text NOT NULL,
    period_start timestamptz NOT NULL,
    period_end timestamptz NOT NULL,
    amount_cents integer NOT NULL,
    stripe_invoice_item_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT organization_metrics_storage_invoice_pkey
        PRIMARY KEY (organization_id, period_start),
    CONSTRAINT organization_metrics_storage_invoice_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_metrics_storage_invoice_amount_cents_check
        CHECK (amount_cents > 0),
    CONSTRAINT organization_metrics_storage_invoice_stripe_invoice_item_id_check
        CHECK (stripe_invoice_item_id IS NULL OR length(stripe_invoice_item_id) > 0)
);

-- migrate:down

DROP TABLE IF EXISTS public.organization_metrics_storage_invoice;
