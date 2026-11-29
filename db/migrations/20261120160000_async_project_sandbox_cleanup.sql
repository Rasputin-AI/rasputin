-- migrate:up

CREATE TABLE public.organization_sandbox_cleanup (
    boxd_machine_id text NOT NULL,
    organization_id text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT organization_sandbox_cleanup_pkey PRIMARY KEY (boxd_machine_id),
    CONSTRAINT organization_sandbox_cleanup_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_sandbox_cleanup_boxd_machine_id_check CHECK (length(boxd_machine_id) > 0)
);

-- Conversation delete (including project cascade) must keep machines billable after
-- investigation/conversation rows are gone. This table is not keyed to those rows.
CREATE OR REPLACE FUNCTION public.enqueue_sandbox_cleanup_on_conversation_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
    IF OLD.boxd_machine_id IS NOT NULL THEN
        INSERT INTO public.organization_sandbox_cleanup (boxd_machine_id, organization_id)
        VALUES (OLD.boxd_machine_id, OLD.organization_id)
        ON CONFLICT (boxd_machine_id) DO NOTHING;
    END IF;
    RETURN OLD;
END;
$$;

CREATE TRIGGER conversations_enqueue_sandbox_cleanup
BEFORE DELETE ON public.conversations
FOR EACH ROW
EXECUTE PROCEDURE public.enqueue_sandbox_cleanup_on_conversation_delete();

-- Provisioning locks investigation then conversation. Matching that order here
-- avoids 40P01 with a concurrent attach during project delete.
CREATE OR REPLACE FUNCTION public.delete_project_investigations_before_conversations()
RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
    DELETE FROM public.investigations WHERE project_id = OLD.id;
    DELETE FROM public.conversations WHERE project_id = OLD.id;
    RETURN OLD;
END;
$$;

CREATE TRIGGER project_delete_investigations_before_conversations
BEFORE DELETE ON public.project
FOR EACH ROW
EXECUTE PROCEDURE public.delete_project_investigations_before_conversations();

ALTER TABLE public.conversations
    DROP CONSTRAINT conversations_project_id_organization_id_fkey;

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_project_id_organization_id_fkey
        FOREIGN KEY (project_id, organization_id)
        REFERENCES public.project(id, organization_id)
        ON DELETE CASCADE;

ALTER TABLE public.organization_sandbox_usage
    ALTER COLUMN investigation_id DROP NOT NULL;

ALTER TABLE public.organization_sandbox_usage
    DROP CONSTRAINT organization_sandbox_usage_investigation_id_fkey;

ALTER TABLE public.organization_sandbox_usage
    ADD CONSTRAINT organization_sandbox_usage_investigation_id_fkey
        FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE SET NULL;

-- migrate:down

ALTER TABLE public.organization_sandbox_usage
    DROP CONSTRAINT organization_sandbox_usage_investigation_id_fkey;

ALTER TABLE public.organization_sandbox_usage
    ADD CONSTRAINT organization_sandbox_usage_investigation_id_fkey
        FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE CASCADE;

ALTER TABLE public.organization_sandbox_usage
    ALTER COLUMN investigation_id SET NOT NULL;

ALTER TABLE public.conversations
    DROP CONSTRAINT conversations_project_id_organization_id_fkey;

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_project_id_organization_id_fkey
        FOREIGN KEY (project_id, organization_id)
        REFERENCES public.project(id, organization_id)
        ON DELETE SET NULL (project_id);

DROP TRIGGER IF EXISTS project_delete_investigations_before_conversations ON public.project;
DROP FUNCTION IF EXISTS public.delete_project_investigations_before_conversations();

DROP TRIGGER IF EXISTS conversations_enqueue_sandbox_cleanup ON public.conversations;
DROP FUNCTION IF EXISTS public.enqueue_sandbox_cleanup_on_conversation_delete();

DROP TABLE IF EXISTS public.organization_sandbox_cleanup;
