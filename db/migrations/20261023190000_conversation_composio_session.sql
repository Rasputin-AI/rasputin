-- migrate:up

ALTER TABLE public.conversations
    ADD COLUMN composio_session_id text,
    ADD COLUMN composio_mcp_url text;

-- migrate:down

ALTER TABLE public.conversations
    DROP COLUMN composio_mcp_url,
    DROP COLUMN composio_session_id;
