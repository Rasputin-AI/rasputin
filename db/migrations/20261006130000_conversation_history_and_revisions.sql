-- migrate:up

CREATE TABLE public.conversation_revisions (
    id text DEFAULT (gen_random_uuid())::text PRIMARY KEY,
    conversation_id text NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    message_id text NOT NULL,
    position bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    content jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (conversation_id, id),
    UNIQUE (conversation_id, message_id),
    UNIQUE (conversation_id, position),
    FOREIGN KEY (conversation_id, message_id)
        REFERENCES public.conversation_messages(conversation_id, id) ON DELETE CASCADE,
    CHECK (jsonb_typeof(content) = 'object')
);

-- Preserve workspace ownership when moving its references off investigations.
INSERT INTO public.conversations (id, organization_id, project_id, agent_key,
    boxd_machine_id, opencode_server_url, opencode_session_id)
SELECT id, organization_id, project_id, 'investigator',
    boxd_machine_id, opencode_server_url, opencode_session_id
FROM public.investigations WHERE conversation_id IS NULL;
UPDATE public.investigations SET conversation_id = id WHERE conversation_id IS NULL;
UPDATE public.conversations AS c SET
    boxd_machine_id = i.boxd_machine_id,
    opencode_server_url = i.opencode_server_url,
    opencode_session_id = i.opencode_session_id
FROM public.investigations AS i WHERE i.conversation_id = c.id;

CREATE UNIQUE INDEX conversations_boxd_machine_id_idx
    ON public.conversations (boxd_machine_id) WHERE boxd_machine_id IS NOT NULL;

ALTER TABLE public.investigations
    DROP COLUMN boxd_machine_id,
    DROP COLUMN opencode_server_url,
    DROP COLUMN opencode_session_id,
    ADD COLUMN fix_pr_revision_id text,
    ADD CONSTRAINT investigations_fix_pr_revision_fkey
        FOREIGN KEY (conversation_id, fix_pr_revision_id)
        REFERENCES public.conversation_revisions(conversation_id, id) ON DELETE SET NULL (fix_pr_revision_id);
ALTER TABLE public.organization_llm_usage ALTER COLUMN project_id DROP NOT NULL;

-- migrate:down

ALTER TABLE public.investigations
    ADD COLUMN boxd_machine_id text,
    ADD COLUMN opencode_server_url text,
    ADD COLUMN opencode_session_id text,
    DROP COLUMN fix_pr_revision_id;
DROP INDEX public.conversations_boxd_machine_id_idx;
CREATE UNIQUE INDEX investigations_boxd_machine_id_idx
    ON public.investigations (boxd_machine_id) WHERE boxd_machine_id IS NOT NULL;
UPDATE public.investigations AS i SET
    boxd_machine_id = c.boxd_machine_id,
    opencode_server_url = c.opencode_server_url,
    opencode_session_id = c.opencode_session_id
FROM public.conversations AS c WHERE i.conversation_id = c.id;
DELETE FROM public.organization_llm_usage WHERE project_id IS NULL;
ALTER TABLE public.organization_llm_usage ALTER COLUMN project_id SET NOT NULL;
DROP TABLE public.conversation_revisions;
