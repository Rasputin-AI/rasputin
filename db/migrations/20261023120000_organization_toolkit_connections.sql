-- migrate:up

CREATE TABLE public.organization_toolkit_connection (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    toolkit_slug text NOT NULL,
    composio_connected_account_id text NOT NULL,
    display_name text NOT NULL,
    connected_by_user_id text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT organization_toolkit_connection_pkey PRIMARY KEY (id),
    CONSTRAINT organization_toolkit_connection_org_toolkit_key
        UNIQUE (organization_id, toolkit_slug),
    CONSTRAINT organization_toolkit_connection_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE
);

CREATE INDEX organization_toolkit_connection_organization_id_idx
    ON public.organization_toolkit_connection USING btree (organization_id);

CREATE TABLE public.project_toolkit_binding (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    project_id text NOT NULL,
    organization_toolkit_connection_id text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT project_toolkit_binding_pkey PRIMARY KEY (id),
    CONSTRAINT project_toolkit_binding_project_id_connection_id_key
        UNIQUE (project_id, organization_toolkit_connection_id),
    CONSTRAINT project_toolkit_binding_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT project_toolkit_binding_connection_id_fkey
        FOREIGN KEY (organization_toolkit_connection_id)
            REFERENCES public.organization_toolkit_connection(id) ON DELETE CASCADE
);

CREATE INDEX project_toolkit_binding_project_id_idx
    ON public.project_toolkit_binding USING btree (project_id);

CREATE INDEX project_toolkit_binding_connection_id_idx
    ON public.project_toolkit_binding USING btree (organization_toolkit_connection_id);

-- migrate:down

DROP TABLE IF EXISTS public.project_toolkit_binding;
DROP TABLE IF EXISTS public.organization_toolkit_connection;
