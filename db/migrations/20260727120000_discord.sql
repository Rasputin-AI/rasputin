-- migrate:up

CREATE TABLE public.discord_guild_connections (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    guild_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT discord_guild_connections_pkey PRIMARY KEY (id),
    CONSTRAINT discord_guild_connections_organization_id_guild_id_key UNIQUE (organization_id, guild_id),
    CONSTRAINT discord_guild_connections_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE
);

CREATE INDEX discord_guild_connections_organization_id_idx ON public.discord_guild_connections USING btree (organization_id);

ALTER TABLE public.project_integration
    ADD COLUMN guild_id text,
    ADD CONSTRAINT project_integration_guild_id_fkey FOREIGN KEY (guild_id) REFERENCES public.discord_guild_connections(id) ON DELETE CASCADE;

CREATE INDEX project_integration_guild_id_idx ON public.project_integration USING btree (guild_id);

-- migrate:down

DROP INDEX IF EXISTS project_integration_guild_id_idx;

ALTER TABLE public.project_integration
    DROP CONSTRAINT IF EXISTS project_integration_guild_id_fkey,
    DROP COLUMN IF EXISTS guild_id;

DROP TABLE IF EXISTS public.discord_guild_connections;
