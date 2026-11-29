-- migrate:up

ALTER TYPE public.organization_llm_usage_kind ADD VALUE 'conversation';

CREATE TYPE public.conversation_status AS ENUM ('open', 'closed');
CREATE TYPE public.conversation_message_role AS ENUM ('user', 'assistant', 'system');
CREATE TYPE public.conversation_sender_type AS ENUM ('user', 'agent', 'system');
CREATE TYPE public.conversation_message_status AS ENUM (
    'pending', 'running', 'completed', 'failed', 'cancelled'
);

ALTER TABLE public.project ADD CONSTRAINT project_id_organization_id_key UNIQUE (id, organization_id);

CREATE TABLE public.conversations (
    id text DEFAULT (gen_random_uuid())::text PRIMARY KEY,
    organization_id text NOT NULL REFERENCES public.organization(id) ON DELETE CASCADE,
    project_id text,
    created_by_user_id text REFERENCES public."user"(id) ON DELETE SET NULL,
    agent_key text NOT NULL CHECK (length(agent_key) > 0),
    title text,
    status public.conversation_status NOT NULL DEFAULT 'open',
    boxd_machine_id text,
    opencode_server_url text,
    opencode_session_id text,
    opencode_version text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    closed_at timestamptz,
    UNIQUE (id, organization_id),
    FOREIGN KEY (project_id, organization_id)
        REFERENCES public.project(id, organization_id) ON DELETE SET NULL (project_id)
);

CREATE INDEX conversations_organization_created_at_idx
    ON public.conversations (organization_id, created_at DESC, id DESC);
CREATE INDEX conversations_project_id_idx ON public.conversations (project_id)
    WHERE project_id IS NOT NULL;

CREATE TABLE public.conversation_messages (
    id text DEFAULT (gen_random_uuid())::text PRIMARY KEY,
    conversation_id text NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    position bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    reply_to_message_id text,
    role public.conversation_message_role NOT NULL,
    sender_type public.conversation_sender_type NOT NULL,
    sender_user_id text REFERENCES public."user"(id) ON DELETE SET NULL,
    sender_agent_key text,
    status public.conversation_message_status NOT NULL DEFAULT 'pending',
    content jsonb NOT NULL DEFAULT '{"version":1,"parts":[]}'::jsonb,
    source_message_ids text[] NOT NULL DEFAULT '{}',
    model_id text,
    error jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    started_at timestamptz,
    completed_at timestamptz,
    UNIQUE (conversation_id, id),
    UNIQUE (conversation_id, position),
    FOREIGN KEY (conversation_id, reply_to_message_id)
        REFERENCES public.conversation_messages(conversation_id, id)
        ON DELETE SET NULL (reply_to_message_id),
    CHECK (reply_to_message_id IS NULL OR reply_to_message_id <> id),
    CHECK (sender_type = 'user' OR sender_user_id IS NULL),
    CHECK (
        (sender_type = 'agent' AND sender_agent_key IS NOT NULL AND length(sender_agent_key) > 0)
        OR (sender_type <> 'agent' AND sender_agent_key IS NULL)
    ),
    CHECK (
        jsonb_typeof(content) = 'object'
        AND content ?& ARRAY['version', 'parts']
        AND jsonb_typeof(content->'version') = 'number'
        AND jsonb_typeof(content->'parts') = 'array'
    ),
    CHECK (error IS NULL OR jsonb_typeof(error) = 'object')
);

CREATE UNIQUE INDEX conversation_messages_active_reply_idx
    ON public.conversation_messages (conversation_id)
    WHERE role = 'assistant' AND sender_type = 'agent' AND status IN ('pending', 'running');
CREATE INDEX conversation_messages_reply_to_idx ON public.conversation_messages (reply_to_message_id)
    WHERE reply_to_message_id IS NOT NULL;

ALTER TABLE public.investigations ADD COLUMN conversation_id text UNIQUE;
ALTER TABLE public.investigations ADD CONSTRAINT investigations_conversation_id_fkey
    FOREIGN KEY (conversation_id, organization_id)
    REFERENCES public.conversations(id, organization_id) ON DELETE SET NULL (conversation_id);

ALTER TABLE public.organization_llm_usage ADD COLUMN conversation_message_id text
    REFERENCES public.conversation_messages(id) ON DELETE SET NULL;
CREATE INDEX organization_llm_usage_conversation_message_idx
    ON public.organization_llm_usage (conversation_message_id)
    WHERE conversation_message_id IS NOT NULL;

-- migrate:down

ALTER TABLE public.organization_llm_usage DROP COLUMN conversation_message_id;
ALTER TABLE public.investigations DROP COLUMN conversation_id;
DROP TABLE public.conversation_messages;
DROP TABLE public.conversations;
ALTER TABLE public.project DROP CONSTRAINT project_id_organization_id_key;
DROP TYPE public.conversation_message_status;
DROP TYPE public.conversation_sender_type;
DROP TYPE public.conversation_message_role;
DROP TYPE public.conversation_status;

DELETE FROM public.organization_llm_usage WHERE usage_kind = 'conversation';
CREATE TYPE public.organization_llm_usage_kind_without_conversation AS ENUM (
    'triage', 'investigation', 'fix_generation',
    'ingest_redaction', 'ingest_embedding', 'ingest_grouping'
);
ALTER TABLE public.organization_llm_usage
    ALTER COLUMN usage_kind TYPE public.organization_llm_usage_kind_without_conversation
    USING usage_kind::text::public.organization_llm_usage_kind_without_conversation;
DROP TYPE public.organization_llm_usage_kind;
ALTER TYPE public.organization_llm_usage_kind_without_conversation
    RENAME TO organization_llm_usage_kind;
