-- migrate:up

ALTER TYPE public.organization_llm_usage_kind
    ADD VALUE IF NOT EXISTS 'ingest_redaction';

-- migrate:down

DELETE FROM public.organization_llm_usage
WHERE usage_kind = 'ingest_redaction';

CREATE TYPE public.organization_llm_usage_kind_without_ingest_redaction AS ENUM (
    'triage',
    'investigation',
    'fix_generation'
);

ALTER TABLE public.organization_llm_usage
    ALTER COLUMN usage_kind TYPE public.organization_llm_usage_kind_without_ingest_redaction
    USING usage_kind::text::public.organization_llm_usage_kind_without_ingest_redaction;

DROP TYPE public.organization_llm_usage_kind;

ALTER TYPE public.organization_llm_usage_kind_without_ingest_redaction
    RENAME TO organization_llm_usage_kind;
