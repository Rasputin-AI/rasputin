-- migrate:up

CREATE TABLE public.slack_alert_threads (
    organization_id text PRIMARY KEY REFERENCES public.organization(id) ON DELETE CASCADE,
    channel_id text NOT NULL,
    thread_ts text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- migrate:down

DROP TABLE IF EXISTS public.slack_alert_threads;
