-- migrate:up

ALTER TABLE public.investigations
    ADD COLUMN opencode_server_url text,
    ADD COLUMN opencode_session_id text;

-- migrate:down

ALTER TABLE public.investigations
    DROP COLUMN opencode_session_id,
    DROP COLUMN opencode_server_url;
