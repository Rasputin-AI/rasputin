-- migrate:up

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_enum e
        JOIN pg_type t ON t.oid = e.enumtypid
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public'
          AND t.typname = 'error_grouping_mode'
          AND e.enumlabel = 'jev'
    ) THEN
        ALTER TYPE public.error_grouping_mode RENAME VALUE 'jev' TO 'semantic';
    END IF;
END
$$;

ALTER TABLE public.error_group_search_docs
    ADD COLUMN IF NOT EXISTS description_hash text;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

UPDATE public.error_group_search_docs
SET description_hash = encode(digest(convert_to(description, 'UTF8'), 'sha256'), 'hex')
WHERE description_hash IS NULL;

ALTER TABLE public.error_group_search_docs
    ALTER COLUMN description_hash SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'error_group_search_docs_project_id_description_hash_key'
    ) THEN
        ALTER TABLE ONLY public.error_group_search_docs
            ADD CONSTRAINT error_group_search_docs_project_id_description_hash_key
            UNIQUE (project_id, description_hash);
    END IF;
END
$$;

-- migrate:down

ALTER TABLE public.error_group_search_docs
    DROP CONSTRAINT IF EXISTS error_group_search_docs_project_id_description_hash_key;

ALTER TABLE public.error_group_search_docs
    DROP COLUMN IF EXISTS description_hash;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_enum e
        JOIN pg_type t ON t.oid = e.enumtypid
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public'
          AND t.typname = 'error_grouping_mode'
          AND e.enumlabel = 'semantic'
    ) AND NOT EXISTS (
        SELECT 1
        FROM pg_enum e
        JOIN pg_type t ON t.oid = e.enumtypid
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public'
          AND t.typname = 'error_grouping_mode'
          AND e.enumlabel = 'jev'
    ) THEN
        ALTER TYPE public.error_grouping_mode RENAME VALUE 'semantic' TO 'jev';
    END IF;
END
$$;
