-- migrate:up

ALTER TABLE public.investigations
    ADD COLUMN discord_channel_id text,
    ADD COLUMN discord_message_id text;

CREATE INDEX investigations_discord_alert_idx
    ON public.investigations (discord_channel_id, discord_message_id)
    WHERE discord_channel_id IS NOT NULL AND discord_message_id IS NOT NULL;

-- migrate:down

DROP INDEX IF EXISTS public.investigations_discord_alert_idx;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS discord_message_id,
    DROP COLUMN IF EXISTS discord_channel_id;
