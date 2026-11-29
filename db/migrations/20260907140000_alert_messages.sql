-- migrate:up

CREATE TYPE public.alert_message_provider AS ENUM ('discord', 'slack');
CREATE TYPE public.alert_message_kind AS ENUM ('error_alert', 'investigation_result');

CREATE TABLE public.alert_messages (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    provider public.alert_message_provider NOT NULL,
    kind public.alert_message_kind NOT NULL,
    error_group_id text NOT NULL,
    investigation_id text,
    channel_id text NOT NULL,
    message_id text NOT NULL,
    parent_message_id text,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT alert_messages_pkey PRIMARY KEY (id),
    CONSTRAINT alert_messages_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT alert_messages_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT alert_messages_error_group_id_fkey
        FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE,
    CONSTRAINT alert_messages_investigation_id_fkey
        FOREIGN KEY (investigation_id) REFERENCES public.investigations(id) ON DELETE CASCADE,
    CONSTRAINT alert_messages_investigation_result_chk
        CHECK (kind <> 'investigation_result' OR investigation_id IS NOT NULL)
);

CREATE UNIQUE INDEX alert_messages_error_alert_provider_idx
    ON public.alert_messages (error_group_id, provider)
    WHERE kind = 'error_alert';

CREATE UNIQUE INDEX alert_messages_investigation_result_provider_idx
    ON public.alert_messages (investigation_id, provider)
    WHERE kind = 'investigation_result';

CREATE INDEX alert_messages_organization_id_idx
    ON public.alert_messages USING btree (organization_id);

CREATE INDEX alert_messages_project_id_idx
    ON public.alert_messages USING btree (project_id);

CREATE INDEX alert_messages_error_group_id_idx
    ON public.alert_messages USING btree (error_group_id);

CREATE INDEX alert_messages_investigation_id_idx
    ON public.alert_messages USING btree (investigation_id)
    WHERE investigation_id IS NOT NULL;

INSERT INTO public.alert_messages (
    organization_id,
    project_id,
    provider,
    kind,
    error_group_id,
    channel_id,
    message_id,
    body
)
SELECT
    organization_id,
    project_id,
    'discord',
    'error_alert',
    id,
    discord_alert_channel_id,
    discord_alert_message_id,
    ''
FROM public.error_groups
WHERE discord_alert_channel_id IS NOT NULL
    AND discord_alert_message_id IS NOT NULL;

INSERT INTO public.alert_messages (
    organization_id,
    project_id,
    provider,
    kind,
    error_group_id,
    channel_id,
    message_id,
    body
)
SELECT DISTINCT ON (investigations.error_group_id)
    investigations.organization_id,
    investigations.project_id,
    'discord',
    'error_alert',
    investigations.error_group_id,
    investigations.discord_channel_id,
    investigations.discord_parent_message_id,
    ''
FROM public.investigations
WHERE investigations.discord_channel_id IS NOT NULL
    AND investigations.discord_parent_message_id IS NOT NULL
    AND NOT EXISTS (
        SELECT 1
        FROM public.alert_messages
        WHERE alert_messages.error_group_id = investigations.error_group_id
            AND alert_messages.provider = 'discord'
            AND alert_messages.kind = 'error_alert'
    )
ORDER BY investigations.error_group_id, investigations.created_at DESC;

INSERT INTO public.alert_messages (
    organization_id,
    project_id,
    provider,
    kind,
    error_group_id,
    investigation_id,
    channel_id,
    message_id,
    parent_message_id,
    body
)
SELECT
    organization_id,
    project_id,
    'discord',
    'investigation_result',
    error_group_id,
    id,
    discord_channel_id,
    discord_result_message_id,
    discord_parent_message_id,
    ''
FROM public.investigations
WHERE discord_channel_id IS NOT NULL
    AND discord_result_message_id IS NOT NULL;

DROP INDEX IF EXISTS public.investigations_discord_result_message_idx;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS discord_parent_message_id,
    DROP COLUMN IF EXISTS discord_result_message_id,
    DROP COLUMN IF EXISTS discord_channel_id;

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS discord_alert_message_id,
    DROP COLUMN IF EXISTS discord_alert_channel_id;

-- migrate:down

ALTER TABLE public.error_groups
    ADD COLUMN IF NOT EXISTS discord_alert_channel_id text,
    ADD COLUMN IF NOT EXISTS discord_alert_message_id text;

ALTER TABLE public.investigations
    ADD COLUMN IF NOT EXISTS discord_channel_id text,
    ADD COLUMN IF NOT EXISTS discord_result_message_id text,
    ADD COLUMN IF NOT EXISTS discord_parent_message_id text;

UPDATE public.error_groups
SET
    discord_alert_channel_id = alert_messages.channel_id,
    discord_alert_message_id = alert_messages.message_id
FROM public.alert_messages
WHERE alert_messages.error_group_id = error_groups.id
    AND alert_messages.provider = 'discord'
    AND alert_messages.kind = 'error_alert';

UPDATE public.investigations
SET
    discord_channel_id = alert_messages.channel_id,
    discord_result_message_id = alert_messages.message_id,
    discord_parent_message_id = alert_messages.parent_message_id
FROM public.alert_messages
WHERE alert_messages.investigation_id = investigations.id
    AND alert_messages.provider = 'discord'
    AND alert_messages.kind = 'investigation_result';

UPDATE public.investigations
SET
    discord_channel_id = COALESCE(investigations.discord_channel_id, alert_messages.channel_id),
    discord_parent_message_id = COALESCE(
        investigations.discord_parent_message_id,
        alert_messages.message_id
    )
FROM public.alert_messages
WHERE alert_messages.error_group_id = investigations.error_group_id
    AND alert_messages.provider = 'discord'
    AND alert_messages.kind = 'error_alert'
    AND investigations.discord_parent_message_id IS NULL;

CREATE INDEX investigations_discord_result_message_idx
    ON public.investigations (discord_channel_id, discord_result_message_id)
    WHERE discord_channel_id IS NOT NULL AND discord_result_message_id IS NOT NULL;

DROP TABLE IF EXISTS public.alert_messages;
DROP TYPE IF EXISTS public.alert_message_kind;
DROP TYPE IF EXISTS public.alert_message_provider;
