-- migrate:up

ALTER TABLE public.investigations
    DROP COLUMN input_tokens,
    DROP COLUMN output_tokens;

-- Retain historical spend under the conversation category instead of deleting usage.
UPDATE public.organization_llm_usage SET usage_kind = 'conversation'
WHERE usage_kind = 'fix_generation';

CREATE TYPE public.organization_llm_usage_kind_cleaned AS ENUM (
    'triage', 'investigation', 'ingest_redaction',
    'ingest_embedding', 'ingest_grouping', 'conversation'
);
ALTER TABLE public.organization_llm_usage
    ALTER COLUMN usage_kind TYPE public.organization_llm_usage_kind_cleaned
    USING usage_kind::text::public.organization_llm_usage_kind_cleaned;
DROP TYPE public.organization_llm_usage_kind;
ALTER TYPE public.organization_llm_usage_kind_cleaned RENAME TO organization_llm_usage_kind;

-- migrate:down

ALTER TABLE public.investigations
    ADD COLUMN input_tokens integer,
    ADD COLUMN output_tokens integer;

ALTER TYPE public.organization_llm_usage_kind ADD VALUE 'fix_generation';
