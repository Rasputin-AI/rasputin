-- migrate:up

ALTER TABLE public.organization
    ADD COLUMN usage_exempt boolean NOT NULL DEFAULT false;

CREATE TABLE public.organization_usage_topup (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    stripe_checkout_session_id text NOT NULL,
    paid_usd numeric(12, 4) NOT NULL,
    credit_usd numeric(12, 4) NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT organization_usage_topup_pkey PRIMARY KEY (id),
    CONSTRAINT organization_usage_topup_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_usage_topup_stripe_checkout_session_id_key
        UNIQUE (stripe_checkout_session_id),
    CONSTRAINT organization_usage_topup_stripe_checkout_session_id_check
        CHECK (length(stripe_checkout_session_id) > 0),
    CONSTRAINT organization_usage_topup_paid_usd_check CHECK (paid_usd > 0),
    CONSTRAINT organization_usage_topup_credit_usd_check CHECK (credit_usd > 0)
);

CREATE INDEX organization_usage_topup_organization_created_at_idx
    ON public.organization_usage_topup (organization_id, created_at);

-- migrate:down

DROP INDEX IF EXISTS public.organization_usage_topup_organization_created_at_idx;
DROP TABLE IF EXISTS public.organization_usage_topup;

ALTER TABLE public.organization
    DROP COLUMN IF EXISTS usage_exempt;
