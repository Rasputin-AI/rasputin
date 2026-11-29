-- migrate:up

CREATE TYPE public.mcp_feedback_kind AS ENUM (
    'wrong_tool',
    'new_tool',
    'other'
);

CREATE TABLE public.mcp_feedback (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    user_id text NOT NULL,
    client_id text NOT NULL,
    kind public.mcp_feedback_kind NOT NULL,
    trying_to_do text NOT NULL,
    tool text,
    suggested_shape text,
    details text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT mcp_feedback_pkey PRIMARY KEY (id),
    CONSTRAINT mcp_feedback_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE
);

CREATE INDEX mcp_feedback_user_id_created_at_idx
    ON public.mcp_feedback (user_id, created_at DESC);

-- migrate:down

DROP TABLE IF EXISTS public.mcp_feedback;
DROP TYPE IF EXISTS public.mcp_feedback_kind;
