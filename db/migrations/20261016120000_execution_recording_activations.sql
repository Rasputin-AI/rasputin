-- migrate:up

CREATE TABLE public.execution_recording_activations (
    organization_id text NOT NULL,
    project_id text NOT NULL,
    environment text NOT NULL,
    execution_key text NOT NULL,
    activated_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    duration_ms integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT execution_recording_activations_pkey
        PRIMARY KEY (project_id, environment, execution_key),
    CONSTRAINT execution_recording_activations_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT execution_recording_activations_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX execution_recording_activations_project_env_expires_at_idx
    ON public.execution_recording_activations (project_id, environment, expires_at);

-- migrate:down

DROP TABLE IF EXISTS public.execution_recording_activations;
