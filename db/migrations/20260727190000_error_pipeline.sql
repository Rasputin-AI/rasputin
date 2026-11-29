-- migrate:up

CREATE TYPE public.error_group_status AS ENUM ('open', 'resolved', 'ignored');
CREATE TYPE public.error_origin AS ENUM ('server', 'client');
CREATE TYPE public.occurrence_sample_reason AS ENUM ('first_n', 'reservoir', 'dimension_change');
CREATE TYPE public.investigation_trigger AS ENUM ('new_fingerprint', 'volume_spike');
CREATE TYPE public.investigation_confidence AS ENUM ('high', 'medium', 'low');
CREATE TYPE public.investigation_status AS ENUM ('pending', 'running', 'completed', 'failed');
CREATE TYPE public.investigation_feedback AS ENUM ('helpful', 'unhelpful');

CREATE TABLE public.deploys (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    release text NOT NULL,
    environment text NOT NULL DEFAULT 'production',
    first_seen_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT deploys_pkey PRIMARY KEY (id),
    CONSTRAINT deploys_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT deploys_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX deploys_project_id_environment_first_seen_at_idx
    ON public.deploys USING btree (project_id, environment, first_seen_at DESC);
CREATE INDEX deploys_organization_id_idx
    ON public.deploys USING btree (organization_id);

CREATE TABLE public.error_groups (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    fingerprint text NOT NULL,
    message text NOT NULL,
    culprit text,
    status public.error_group_status NOT NULL DEFAULT 'open',
    first_seen_at timestamp with time zone NOT NULL,
    last_seen_at timestamp with time zone NOT NULL,
    resolved_at timestamp with time zone,
    first_deploy_id text,
    occurrence_count bigint NOT NULL DEFAULT 0,
    daily_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
    counts_by_release jsonb NOT NULL DEFAULT '{}'::jsonb,
    last_triggered_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT error_groups_pkey PRIMARY KEY (id),
    CONSTRAINT error_groups_project_id_fingerprint_key UNIQUE (project_id, fingerprint),
    CONSTRAINT error_groups_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT error_groups_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT error_groups_first_deploy_id_fkey
        FOREIGN KEY (first_deploy_id) REFERENCES public.deploys(id) ON DELETE SET NULL
);

CREATE INDEX error_groups_project_id_last_seen_at_idx
    ON public.error_groups USING btree (project_id, last_seen_at DESC);
CREATE INDEX error_groups_organization_id_idx
    ON public.error_groups USING btree (organization_id);
CREATE INDEX error_groups_project_id_status_idx
    ON public.error_groups USING btree (project_id, status);

CREATE TABLE public.occurrences (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    error_group_id text NOT NULL,
    deploy_id text,
    release text,
    environment text NOT NULL DEFAULT 'production',
    origin public.error_origin NOT NULL DEFAULT 'server',
    sample_reason public.occurrence_sample_reason NOT NULL,
    message text NOT NULL,
    stack_frames jsonb NOT NULL,
    request_method text,
    request_route text,
    request_status integer,
    occurred_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT occurrences_pkey PRIMARY KEY (id),
    CONSTRAINT occurrences_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT occurrences_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT occurrences_error_group_id_fkey
        FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE,
    CONSTRAINT occurrences_deploy_id_fkey
        FOREIGN KEY (deploy_id) REFERENCES public.deploys(id) ON DELETE SET NULL
);

CREATE INDEX occurrences_error_group_id_occurred_at_idx
    ON public.occurrences USING btree (error_group_id, occurred_at DESC);
CREATE INDEX occurrences_expires_at_idx
    ON public.occurrences USING btree (expires_at);
CREATE INDEX occurrences_deploy_id_idx
    ON public.occurrences USING btree (deploy_id);
CREATE INDEX occurrences_organization_id_idx
    ON public.occurrences USING btree (organization_id);

CREATE TABLE public.investigations (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    organization_id text NOT NULL,
    project_id text NOT NULL,
    error_group_id text NOT NULL,
    trigger_reason public.investigation_trigger NOT NULL,
    status public.investigation_status NOT NULL DEFAULT 'pending',
    confidence public.investigation_confidence,
    summary text,
    evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
    deploy_id text,
    agent_version text NOT NULL,
    input_tokens integer,
    output_tokens integer,
    feedback public.investigation_feedback,
    feedback_at timestamp with time zone,
    slack_channel_id text,
    slack_message_ts text,
    notified_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at timestamp with time zone,
    CONSTRAINT investigations_pkey PRIMARY KEY (id),
    CONSTRAINT investigations_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT investigations_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE,
    CONSTRAINT investigations_error_group_id_fkey
        FOREIGN KEY (error_group_id) REFERENCES public.error_groups(id) ON DELETE CASCADE,
    CONSTRAINT investigations_deploy_id_fkey
        FOREIGN KEY (deploy_id) REFERENCES public.deploys(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX investigations_one_active_per_group_idx
    ON public.investigations USING btree (error_group_id)
    WHERE status IN ('pending', 'running');

CREATE UNIQUE INDEX investigations_slack_message_idx
    ON public.investigations USING btree (slack_channel_id, slack_message_ts)
    WHERE slack_channel_id IS NOT NULL AND slack_message_ts IS NOT NULL;

CREATE INDEX investigations_error_group_id_created_at_idx
    ON public.investigations USING btree (error_group_id, created_at DESC);
CREATE INDEX investigations_project_id_created_at_idx
    ON public.investigations USING btree (project_id, created_at DESC);
CREATE INDEX investigations_organization_id_idx
    ON public.investigations USING btree (organization_id);

-- migrate:down

DROP TABLE IF EXISTS public.investigations;
DROP TABLE IF EXISTS public.occurrences;
DROP TABLE IF EXISTS public.error_groups;
DROP TABLE IF EXISTS public.deploys;

DROP TYPE IF EXISTS public.investigation_feedback;
DROP TYPE IF EXISTS public.investigation_status;
DROP TYPE IF EXISTS public.investigation_confidence;
DROP TYPE IF EXISTS public.investigation_trigger;
DROP TYPE IF EXISTS public.occurrence_sample_reason;
DROP TYPE IF EXISTS public.error_origin;
DROP TYPE IF EXISTS public.error_group_status;
