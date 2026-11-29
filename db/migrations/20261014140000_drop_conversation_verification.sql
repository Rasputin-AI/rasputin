-- migrate:up

DROP TABLE IF EXISTS public.conversation_verification_runs;

DELETE FROM public.conversation_revisions WHERE kind = 'verification';

UPDATE public.conversation_messages
SET content = jsonb_set(
    content,
    '{parts}',
    COALESCE(
        (
            SELECT jsonb_agg(part)
            FROM jsonb_array_elements(COALESCE(content -> 'parts', '[]'::jsonb)) AS part
            WHERE part ->> 'type' IS DISTINCT FROM 'verification'
        ),
        '[]'::jsonb
    )
)
WHERE content -> 'parts' @> '[{"type":"verification"}]';

ALTER TABLE public.conversation_revisions
    DROP CONSTRAINT conversation_revisions_kind_check,
    ADD CONSTRAINT conversation_revisions_kind_check
        CHECK (kind = ANY (ARRAY['report'::text, 'fix'::text]));

DROP TYPE IF EXISTS public.conversation_verification_run_trigger;
DROP TYPE IF EXISTS public.conversation_verification_run_status;

-- migrate:down

ALTER TABLE public.conversation_revisions
    DROP CONSTRAINT conversation_revisions_kind_check,
    ADD CONSTRAINT conversation_revisions_kind_check
        CHECK (kind = ANY (ARRAY['report'::text, 'fix'::text, 'verification'::text]));

CREATE TYPE public.conversation_verification_run_status AS ENUM (
    'running',
    'verified',
    'failed',
    'blocked'
);
CREATE TYPE public.conversation_verification_run_trigger AS ENUM (
    'turn',
    'rerun'
);

CREATE TABLE public.conversation_verification_runs (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    conversation_id text NOT NULL,
    message_id text NOT NULL,
    recipe_revision_id text NOT NULL,
    fix_revision_id text,
    status public.conversation_verification_run_status NOT NULL,
    trigger public.conversation_verification_run_trigger NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    result jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT conversation_verification_runs_pkey PRIMARY KEY (id),
    CONSTRAINT conversation_verification_runs_conversation_id_id_key UNIQUE (conversation_id, id),
    CONSTRAINT conversation_verification_runs_result_check
        CHECK ((result IS NULL) OR (jsonb_typeof(result) = 'object'::text)),
    CONSTRAINT conversation_verification_runs_conversation_id_fkey
        FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE,
    CONSTRAINT conversation_verification_runs_message_fkey
        FOREIGN KEY (conversation_id, message_id)
        REFERENCES public.conversation_messages(conversation_id, id) ON DELETE CASCADE,
    CONSTRAINT conversation_verification_runs_recipe_fkey
        FOREIGN KEY (conversation_id, recipe_revision_id)
        REFERENCES public.conversation_revisions(conversation_id, id),
    CONSTRAINT conversation_verification_runs_fix_fkey
        FOREIGN KEY (conversation_id, fix_revision_id)
        REFERENCES public.conversation_revisions(conversation_id, id)
);

CREATE UNIQUE INDEX conversation_verification_runs_running_idx
    ON public.conversation_verification_runs (conversation_id)
    WHERE (status = 'running');

CREATE INDEX conversation_verification_runs_conversation_id_idx
    ON public.conversation_verification_runs (conversation_id, created_at DESC);
