-- migrate:up

DROP INDEX IF EXISTS public.investigations_slack_message_idx;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS slack_channel_id,
    DROP COLUMN IF EXISTS slack_message_ts;

-- migrate:down

ALTER TABLE public.investigations
    ADD COLUMN IF NOT EXISTS slack_channel_id text NULL,
    ADD COLUMN IF NOT EXISTS slack_message_ts text NULL;
