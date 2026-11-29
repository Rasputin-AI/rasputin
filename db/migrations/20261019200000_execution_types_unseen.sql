-- migrate:up

ALTER TABLE public.execution_types
    ALTER COLUMN first_seen_at DROP NOT NULL,
    ALTER COLUMN last_seen_at DROP NOT NULL;

-- migrate:down

UPDATE public.execution_types
SET
    first_seen_at = COALESCE(first_seen_at, last_seen_at, CURRENT_TIMESTAMP),
    last_seen_at = COALESCE(last_seen_at, first_seen_at, CURRENT_TIMESTAMP);

ALTER TABLE public.execution_types
    ALTER COLUMN first_seen_at SET NOT NULL,
    ALTER COLUMN last_seen_at SET NOT NULL;
