-- migrate:up

CREATE TABLE public.sdk_instances (
    project_id text NOT NULL,
    instance_id text NOT NULL,
    organization_id text NOT NULL,
    environment text NOT NULL,
    sdk_name text NOT NULL,
    sdk_version text NOT NULL,
    release text,
    pid integer,
    started_at timestamp with time zone NOT NULL,
    last_seen_at timestamp with time zone NOT NULL,
    reported_mode text NOT NULL,
    reported_settings jsonb NOT NULL,
    capabilities text[] NOT NULL DEFAULT '{}',
    CONSTRAINT sdk_instances_pkey PRIMARY KEY (project_id, instance_id),
    CONSTRAINT sdk_instances_reported_mode_check CHECK (reported_mode IN ('full', 'adaptive')),
    CONSTRAINT sdk_instances_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT sdk_instances_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX sdk_instances_project_env_last_seen_idx
    ON public.sdk_instances (project_id, environment, last_seen_at DESC);

CREATE TABLE public.execution_types (
    project_id text NOT NULL,
    environment text NOT NULL,
    execution_key text NOT NULL,
    organization_id text NOT NULL,
    kind text NOT NULL,
    http_method text,
    route text,
    name text,
    first_seen_at timestamp with time zone NOT NULL,
    last_seen_at timestamp with time zone NOT NULL,
    CONSTRAINT execution_types_pkey PRIMARY KEY (project_id, environment, execution_key),
    CONSTRAINT execution_types_execution_key_length CHECK (char_length(execution_key) BETWEEN 1 AND 256),
    CONSTRAINT execution_types_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT execution_types_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX execution_types_project_env_last_seen_idx
    ON public.execution_types (project_id, environment, last_seen_at DESC);

CREATE TABLE public.sdk_instance_execution_types (
    project_id text NOT NULL,
    instance_id text NOT NULL,
    execution_key text NOT NULL,
    environment text NOT NULL,
    last_seen_at timestamp with time zone NOT NULL,
    CONSTRAINT sdk_instance_execution_types_pkey PRIMARY KEY (project_id, instance_id, execution_key),
    CONSTRAINT sdk_instance_execution_types_instance_fkey
        FOREIGN KEY (project_id, instance_id) REFERENCES public.sdk_instances (project_id, instance_id) ON DELETE CASCADE,
    CONSTRAINT sdk_instance_execution_types_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX sdk_instance_execution_types_project_env_key_idx
    ON public.sdk_instance_execution_types (project_id, environment, execution_key, last_seen_at DESC);

CREATE TABLE public.execution_recording_sessions (
    id text NOT NULL,
    project_id text NOT NULL,
    organization_id text NOT NULL,
    environment text NOT NULL,
    execution_key text NOT NULL,
    requested_count integer NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    status text NOT NULL,
    settings_overrides jsonb,
    created_by text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    cancelled_at timestamp with time zone,
    CONSTRAINT execution_recording_sessions_pkey PRIMARY KEY (id),
    CONSTRAINT execution_recording_sessions_count_check CHECK (requested_count BETWEEN 1 AND 10),
    CONSTRAINT execution_recording_sessions_status_check CHECK (status IN ('active', 'cancelled', 'expired', 'complete')),
    CONSTRAINT execution_recording_sessions_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT execution_recording_sessions_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX execution_recording_sessions_one_active_idx
    ON public.execution_recording_sessions (project_id, environment, execution_key)
    WHERE status = 'active';

CREATE INDEX execution_recording_sessions_project_env_status_idx
    ON public.execution_recording_sessions (project_id, environment, status, expires_at);

CREATE TABLE public.execution_recording_reservations (
    id text NOT NULL,
    session_id text NOT NULL,
    instance_id text,
    status text NOT NULL,
    granted_at timestamp with time zone,
    consumed_at timestamp with time zone,
    received_at timestamp with time zone,
    CONSTRAINT execution_recording_reservations_pkey PRIMARY KEY (id),
    CONSTRAINT execution_recording_reservations_status_check
        CHECK (status IN ('available', 'allocated', 'consumed', 'received', 'released', 'expired')),
    CONSTRAINT execution_recording_reservations_session_id_fkey
        FOREIGN KEY (session_id) REFERENCES public.execution_recording_sessions(id) ON DELETE CASCADE
);

CREATE INDEX execution_recording_reservations_session_status_idx
    ON public.execution_recording_reservations (session_id, status);

CREATE TABLE public.execution_recordings (
    id text NOT NULL,
    reservation_id text NOT NULL,
    session_id text NOT NULL,
    project_id text NOT NULL,
    organization_id text NOT NULL,
    environment text NOT NULL,
    execution_key text NOT NULL,
    execution_id text NOT NULL,
    outcome text NOT NULL,
    occurrence_id text,
    capture_completeness text NOT NULL,
    capture_reason text,
    function_values text NOT NULL,
    state jsonb NOT NULL,
    state_bytes integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT execution_recordings_pkey PRIMARY KEY (id),
    CONSTRAINT execution_recordings_reservation_id_key UNIQUE (reservation_id),
    CONSTRAINT execution_recordings_outcome_check CHECK (outcome IN ('success', 'error')),
    CONSTRAINT execution_recordings_function_values_check CHECK (function_values IN ('full', 'selective', 'none')),
    CONSTRAINT execution_recordings_reservation_id_fkey
        FOREIGN KEY (reservation_id) REFERENCES public.execution_recording_reservations(id) ON DELETE CASCADE,
    CONSTRAINT execution_recordings_session_id_fkey
        FOREIGN KEY (session_id) REFERENCES public.execution_recording_sessions(id) ON DELETE CASCADE,
    CONSTRAINT execution_recordings_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT execution_recordings_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX execution_recordings_session_created_idx
    ON public.execution_recordings (session_id, created_at DESC);

CREATE INDEX execution_recordings_project_created_idx
    ON public.execution_recordings (project_id, created_at);

-- migrate:down

DROP TABLE IF EXISTS public.execution_recordings;
DROP TABLE IF EXISTS public.execution_recording_reservations;
DROP TABLE IF EXISTS public.execution_recording_sessions;
DROP TABLE IF EXISTS public.sdk_instance_execution_types;
DROP TABLE IF EXISTS public.execution_types;
DROP TABLE IF EXISTS public.sdk_instances;
