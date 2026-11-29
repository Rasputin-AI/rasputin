-- migrate:up

UPDATE public.investigations
SET trigger_reason = 'new_fingerprint'
WHERE trigger_reason = 'volume_spike';

-- folded_trigger_reason lives in jsonb; normalize any stale volume_spike entries
UPDATE public.investigations
SET related_error_group_ids = (
    SELECT COALESCE(
        jsonb_agg(
            CASE
                WHEN elem->>'folded_trigger_reason' = 'volume_spike'
                    THEN jsonb_set(elem, '{folded_trigger_reason}', '"new_fingerprint"')
                ELSE elem
            END
        ),
        '[]'::jsonb
    )
    FROM jsonb_array_elements(related_error_group_ids) AS elem
)
WHERE related_error_group_ids @> '[{"folded_trigger_reason":"volume_spike"}]'::jsonb;

CREATE TYPE public.investigation_trigger_new AS ENUM (
    'new_fingerprint',
    'regression',
    'regression_mismatch'
);

ALTER TABLE public.investigations
    ALTER COLUMN trigger_reason TYPE public.investigation_trigger_new
    USING trigger_reason::text::public.investigation_trigger_new;

DROP TYPE public.investigation_trigger;

ALTER TYPE public.investigation_trigger_new RENAME TO investigation_trigger;

-- migrate:down

CREATE TYPE public.investigation_trigger_old AS ENUM (
    'new_fingerprint',
    'volume_spike',
    'regression',
    'regression_mismatch'
);

ALTER TABLE public.investigations
    ALTER COLUMN trigger_reason TYPE public.investigation_trigger_old
    USING trigger_reason::text::public.investigation_trigger_old;

DROP TYPE public.investigation_trigger;

ALTER TYPE public.investigation_trigger_old RENAME TO investigation_trigger;
