-- migrate:up

CREATE TABLE public.slack_installations (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    team_id text NOT NULL,
    team_name text NOT NULL,
    bot_user_id text NOT NULL,
    encrypted_bot_token text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT slack_installations_pkey PRIMARY KEY (id),
    CONSTRAINT slack_installations_organization_id_team_id_key UNIQUE (organization_id, team_id),
    CONSTRAINT slack_installations_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE
);

CREATE INDEX slack_installations_organization_id_idx
    ON public.slack_installations USING btree (organization_id);

CREATE INDEX slack_installations_team_id_idx
    ON public.slack_installations USING btree (team_id);

ALTER TABLE public.project_integration
    ADD COLUMN slack_installation_id text,
    ADD CONSTRAINT project_integration_slack_installation_id_fkey
        FOREIGN KEY (slack_installation_id) REFERENCES public.slack_installations(id) ON DELETE CASCADE;

CREATE INDEX project_integration_slack_installation_id_idx
    ON public.project_integration USING btree (slack_installation_id);

-- migrate:down

DROP INDEX IF EXISTS project_integration_slack_installation_id_idx;

ALTER TABLE public.project_integration
    DROP CONSTRAINT IF EXISTS project_integration_slack_installation_id_fkey,
    DROP COLUMN IF EXISTS slack_installation_id;

DROP TABLE IF EXISTS public.slack_installations;
