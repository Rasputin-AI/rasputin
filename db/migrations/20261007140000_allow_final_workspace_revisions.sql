-- migrate:up

-- A final workspace sync can discover output changes after a turn was saved.
-- Keep these as new revisions so reviewed patches and PR references stay immutable.
ALTER TABLE public.conversation_revisions DROP CONSTRAINT conversation_revisions_message_kind_key;

-- migrate:down

-- Rollback requires at most one revision per message and kind.
ALTER TABLE public.conversation_revisions
    ADD CONSTRAINT conversation_revisions_message_kind_key UNIQUE (conversation_id, message_id, kind);
