-- migrate:up

ALTER TABLE public.organization_toolkit_connection
    DROP CONSTRAINT IF EXISTS organization_toolkit_connection_org_toolkit_key,
    DROP CONSTRAINT IF EXISTS organization_toolkit_connection_organization_id_toolkit_slug_ke;

ALTER TABLE public.organization_toolkit_connection
    ADD CONSTRAINT organization_toolkit_connection_composio_account_id_key
    UNIQUE (composio_connected_account_id);

-- migrate:down

ALTER TABLE public.organization_toolkit_connection
    DROP CONSTRAINT IF EXISTS organization_toolkit_connection_composio_account_id_key;

ALTER TABLE public.organization_toolkit_connection
    ADD CONSTRAINT organization_toolkit_connection_org_toolkit_key
    UNIQUE (organization_id, toolkit_slug);
