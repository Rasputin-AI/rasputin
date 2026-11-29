-- migrate:up

CREATE TYPE public.organization_credit_ledger_kind AS ENUM (
    'included_grant',
    'included_expire',
    'purchase',
    'debit',
    'hold',
    'hold_release',
    'refund'
);

CREATE TYPE public.organization_credit_ledger_bucket AS ENUM (
    'included',
    'purchased'
);

CREATE TYPE public.organization_credit_ledger_source AS ENUM (
    'period',
    'topup',
    'llm',
    'sandbox',
    'hold'
);

CREATE TABLE public.organization_credit_account (
    organization_id text NOT NULL,
    included_available_usd numeric(12, 4) NOT NULL DEFAULT 0,
    purchased_available_usd numeric(12, 4) NOT NULL DEFAULT 0,
    included_period_start timestamptz,
    CONSTRAINT organization_credit_account_pkey PRIMARY KEY (organization_id),
    CONSTRAINT organization_credit_account_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_credit_account_included_available_usd_check
        CHECK (included_available_usd >= 0),
    CONSTRAINT organization_credit_account_purchased_available_usd_check
        CHECK (purchased_available_usd >= 0)
);

CREATE TABLE public.organization_credit_ledger (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    kind public.organization_credit_ledger_kind NOT NULL,
    bucket public.organization_credit_ledger_bucket NOT NULL,
    source public.organization_credit_ledger_source NOT NULL,
    amount_usd numeric(12, 4) NOT NULL,
    idempotency_key text NOT NULL,
    investigation_id text,
    conversation_message_id text,
    stripe_checkout_session_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT organization_credit_ledger_pkey PRIMARY KEY (id),
    CONSTRAINT organization_credit_ledger_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_credit_ledger_investigation_id_fkey
        FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL,
    CONSTRAINT organization_credit_ledger_conversation_message_id_fkey
        FOREIGN KEY (conversation_message_id) REFERENCES public.conversation_messages(id) ON DELETE SET NULL,
    CONSTRAINT organization_credit_ledger_idempotency_key_key UNIQUE (idempotency_key),
    CONSTRAINT organization_credit_ledger_idempotency_key_check CHECK (length(idempotency_key) > 0)
);

CREATE INDEX organization_credit_ledger_organization_created_at_idx
    ON public.organization_credit_ledger (organization_id, created_at);

CREATE TABLE public.organization_sandbox_usage (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    investigation_id text NOT NULL,
    boxd_machine_id text NOT NULL,
    window_start timestamptz NOT NULL,
    window_end timestamptz NOT NULL,
    cost_micro bigint NOT NULL,
    currency text NOT NULL DEFAULT 'USD',
    cost_usd numeric(12, 4) NOT NULL,
    CONSTRAINT organization_sandbox_usage_pkey PRIMARY KEY (id),
    CONSTRAINT organization_sandbox_usage_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_sandbox_usage_investigation_id_fkey
        FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE CASCADE,
    CONSTRAINT organization_sandbox_usage_machine_window_key UNIQUE (boxd_machine_id, window_end),
    CONSTRAINT organization_sandbox_usage_boxd_machine_id_check CHECK (length(boxd_machine_id) > 0),
    CONSTRAINT organization_sandbox_usage_cost_micro_check CHECK (cost_micro >= 0),
    CONSTRAINT organization_sandbox_usage_cost_usd_check CHECK (cost_usd >= 0),
    CONSTRAINT organization_sandbox_usage_window_check CHECK (window_end >= window_start)
);

CREATE TABLE public.organization_metrics_storage (
    organization_id text NOT NULL,
    used_bytes bigint NOT NULL DEFAULT 0,
    paused_at timestamptz,
    CONSTRAINT organization_metrics_storage_pkey PRIMARY KEY (organization_id),
    CONSTRAINT organization_metrics_storage_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_metrics_storage_used_bytes_check CHECK (used_bytes >= 0)
);

CREATE TABLE public.organization_metrics_storage_sample (
    organization_id text NOT NULL,
    sampled_at timestamptz NOT NULL,
    used_bytes bigint NOT NULL,
    included_bytes bigint NOT NULL,
    plan text NOT NULL,
    CONSTRAINT organization_metrics_storage_sample_pkey PRIMARY KEY (organization_id, sampled_at),
    CONSTRAINT organization_metrics_storage_sample_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_metrics_storage_sample_used_bytes_check CHECK (used_bytes >= 0),
    CONSTRAINT organization_metrics_storage_sample_included_bytes_check CHECK (included_bytes >= 0),
    CONSTRAINT organization_metrics_storage_sample_plan_check CHECK (length(plan) > 0)
);

CREATE TABLE public.organization_recording_period_usage (
    organization_id text NOT NULL,
    period_start timestamptz NOT NULL,
    captured_count integer NOT NULL DEFAULT 0,
    CONSTRAINT organization_recording_period_usage_pkey PRIMARY KEY (organization_id, period_start),
    CONSTRAINT organization_recording_period_usage_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_recording_period_usage_captured_count_check CHECK (captured_count >= 0)
);

CREATE TABLE public.organization_billing_settings (
    organization_id text NOT NULL,
    metrics_storage_spend_limit_usd numeric(12, 4),
    CONSTRAINT organization_billing_settings_pkey PRIMARY KEY (organization_id),
    CONSTRAINT organization_billing_settings_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_billing_settings_spend_limit_check
        CHECK (metrics_storage_spend_limit_usd IS NULL OR metrics_storage_spend_limit_usd >= 0)
);

INSERT INTO public.organization_credit_account (organization_id)
SELECT id FROM public.organization
ON CONFLICT (organization_id) DO NOTHING;

INSERT INTO public.organization_metrics_storage (organization_id)
SELECT id FROM public.organization
ON CONFLICT (organization_id) DO NOTHING;

WITH metric_bytes AS (
    SELECT p.organization_id, SUM(pg_column_size(m.*))::bigint AS used_bytes
    FROM public.function_metrics_1m AS m
    INNER JOIN public.project AS p ON p.id = m.project_id
    GROUP BY p.organization_id
    UNION ALL
    SELECT p.organization_id, SUM(pg_column_size(m.*))::bigint AS used_bytes
    FROM public.function_metrics_daily AS m
    INNER JOIN public.project AS p ON p.id = m.project_id
    GROUP BY p.organization_id
    UNION ALL
    SELECT p.organization_id, SUM(pg_column_size(m.*))::bigint AS used_bytes
    FROM public.execution_metrics_1m AS m
    INNER JOIN public.project AS p ON p.id = m.project_id
    GROUP BY p.organization_id
    UNION ALL
    SELECT p.organization_id, SUM(pg_column_size(m.*))::bigint AS used_bytes
    FROM public.execution_metrics_daily AS m
    INNER JOIN public.project AS p ON p.id = m.project_id
    GROUP BY p.organization_id
),
totals AS (
    SELECT organization_id, SUM(used_bytes)::bigint AS used_bytes
    FROM metric_bytes
    GROUP BY organization_id
)
UPDATE public.organization_metrics_storage AS storage
SET used_bytes = totals.used_bytes
FROM totals
WHERE storage.organization_id = totals.organization_id;

WITH entitled AS (
    SELECT DISTINCT ON (s."referenceId")
        s."referenceId" AS organization_id,
        s."periodStart" AS period_start,
        s."periodEnd" AS period_end
    FROM public.subscription AS s
    WHERE s.status IN ('active', 'trialing', 'past_due')
        AND s."periodStart" IS NOT NULL
    ORDER BY s."referenceId", s."periodEnd" DESC NULLS LAST
)
INSERT INTO public.organization_recording_period_usage (organization_id, period_start, captured_count)
SELECT
    recording.organization_id,
    entitled.period_start,
    COUNT(*)::integer
FROM public.execution_recordings AS recording
INNER JOIN entitled ON entitled.organization_id = recording.organization_id
WHERE recording.created_at >= entitled.period_start
    AND (entitled.period_end IS NULL OR recording.created_at < entitled.period_end)
GROUP BY recording.organization_id, entitled.period_start
ON CONFLICT (organization_id, period_start) DO UPDATE
SET captured_count = EXCLUDED.captured_count;

INSERT INTO public.organization_recording_period_usage (organization_id, period_start, captured_count)
SELECT
    recording.organization_id,
    (date_trunc('month', (now() AT TIME ZONE 'utc')) AT TIME ZONE 'utc'),
    COUNT(*)::integer
FROM public.execution_recordings AS recording
WHERE NOT EXISTS (
        SELECT 1
        FROM public.subscription AS s
        WHERE s."referenceId" = recording.organization_id
            AND s.status IN ('active', 'trialing', 'past_due')
            AND s."periodStart" IS NOT NULL
    )
    AND recording.created_at >= (date_trunc('month', (now() AT TIME ZONE 'utc')) AT TIME ZONE 'utc')
GROUP BY recording.organization_id
ON CONFLICT (organization_id, period_start) DO UPDATE
SET captured_count = EXCLUDED.captured_count;

-- migrate:down

DROP TABLE IF EXISTS public.organization_billing_settings;
DROP TABLE IF EXISTS public.organization_recording_period_usage;
DROP TABLE IF EXISTS public.organization_metrics_storage_sample;
DROP TABLE IF EXISTS public.organization_metrics_storage;
DROP TABLE IF EXISTS public.organization_sandbox_usage;
DROP TABLE IF EXISTS public.organization_credit_ledger;
DROP TABLE IF EXISTS public.organization_credit_account;

DROP TYPE IF EXISTS public.organization_credit_ledger_source;
DROP TYPE IF EXISTS public.organization_credit_ledger_bucket;
DROP TYPE IF EXISTS public.organization_credit_ledger_kind;
