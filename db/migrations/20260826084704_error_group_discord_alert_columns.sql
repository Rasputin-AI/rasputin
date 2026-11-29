-- migrate:up

ALTER TABLE public.error_groups
    ADD COLUMN error_alerted_at timestamp with time zone,
    ADD COLUMN discord_alert_channel_id text,
    ADD COLUMN discord_alert_message_id text;

-- migrate:down

ALTER TABLE public.error_groups
    DROP COLUMN IF EXISTS discord_alert_message_id,
    DROP COLUMN IF EXISTS discord_alert_channel_id,
    DROP COLUMN IF EXISTS error_alerted_at;
