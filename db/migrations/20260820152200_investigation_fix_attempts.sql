-- migrate:up

CREATE TYPE public.fix_attempt_status AS ENUM (
    'pending',
    'running',
    'ready',
    'pushing',
    'pushed',
    'failed'
);

CREATE TABLE public.investigation_fix_attempts (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    investigation_id text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    status public.fix_attempt_status NOT NULL DEFAULT 'pending',
    attempt_number integer NOT NULL DEFAULT 1,
    claim_generation integer NOT NULL DEFAULT 0,
    retry_count integer NOT NULL DEFAULT 0,
    base_sha text,
    base_tree_sha text,
    branch text,
    edits jsonb NOT NULL DEFAULT '[]'::jsonb,
    result_files jsonb NOT NULL DEFAULT '[]'::jsonb,
    validation_result jsonb,
    progress jsonb NOT NULL DEFAULT '[]'::jsonb,
    failure_reason text,
    input_tokens integer,
    output_tokens integer,
    pr_number integer,
    pr_url text,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    pushed_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT investigation_fix_attempts_pkey PRIMARY KEY (id),
    CONSTRAINT investigation_fix_attempts_investigation_id_fkey
        FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE CASCADE,
    CONSTRAINT investigation_fix_attempts_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT investigation_fix_attempts_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT investigation_fix_attempts_attempt_number_check
        CHECK (attempt_number > 0),
    CONSTRAINT investigation_fix_attempts_claim_generation_check
        CHECK (claim_generation >= 0),
    CONSTRAINT investigation_fix_attempts_retry_count_check
        CHECK (retry_count >= 0),
    CONSTRAINT investigation_fix_attempts_input_tokens_check
        CHECK (input_tokens IS NULL OR input_tokens >= 0),
    CONSTRAINT investigation_fix_attempts_output_tokens_check
        CHECK (output_tokens IS NULL OR output_tokens >= 0),
    CONSTRAINT investigation_fix_attempts_pr_number_check
        CHECK (pr_number IS NULL OR pr_number > 0)
);

CREATE UNIQUE INDEX investigation_fix_attempts_active_or_ready_idx
    ON public.investigation_fix_attempts (investigation_id)
    WHERE status IN ('pending', 'running', 'ready', 'pushing');

CREATE INDEX investigation_fix_attempts_status_created_at_idx
    ON public.investigation_fix_attempts (status, created_at);

CREATE UNIQUE INDEX investigation_fix_attempts_investigation_attempt_idx
    ON public.investigation_fix_attempts (investigation_id, attempt_number);

ALTER TABLE public.investigations
    RENAME COLUMN discord_message_id TO discord_result_message_id;

ALTER TABLE public.investigations
    ADD COLUMN discord_parent_message_id text;

DROP INDEX IF EXISTS public.investigations_discord_alert_idx;

CREATE INDEX investigations_discord_result_message_idx
    ON public.investigations (discord_channel_id, discord_result_message_id)
    WHERE discord_channel_id IS NOT NULL AND discord_result_message_id IS NOT NULL;

ALTER TYPE public.organization_llm_usage_kind
    ADD VALUE IF NOT EXISTS 'fix_generation';

-- migrate:down

DELETE FROM public.organization_llm_usage
WHERE usage_kind = 'fix_generation';

CREATE TYPE public.organization_llm_usage_kind_without_fix_generation AS ENUM (
    'triage',
    'investigation'
);

ALTER TABLE public.organization_llm_usage
    ALTER COLUMN usage_kind TYPE public.organization_llm_usage_kind_without_fix_generation
    USING usage_kind::text::public.organization_llm_usage_kind_without_fix_generation;

DROP TYPE public.organization_llm_usage_kind;

ALTER TYPE public.organization_llm_usage_kind_without_fix_generation
    RENAME TO organization_llm_usage_kind;

DROP INDEX IF EXISTS public.investigations_discord_result_message_idx;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS discord_parent_message_id;

ALTER TABLE public.investigations
    RENAME COLUMN discord_result_message_id TO discord_message_id;

CREATE INDEX investigations_discord_alert_idx
    ON public.investigations (discord_channel_id, discord_message_id)
    WHERE discord_channel_id IS NOT NULL AND discord_message_id IS NOT NULL;

DROP INDEX IF EXISTS public.investigation_fix_attempts_investigation_attempt_idx;
DROP INDEX IF EXISTS public.investigation_fix_attempts_status_created_at_idx;
DROP INDEX IF EXISTS public.investigation_fix_attempts_active_or_ready_idx;
DROP TABLE IF EXISTS public.investigation_fix_attempts;
DROP TYPE IF EXISTS public.fix_attempt_status;
