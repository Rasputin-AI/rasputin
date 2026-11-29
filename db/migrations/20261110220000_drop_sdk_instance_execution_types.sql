-- migrate:up

DROP TABLE IF EXISTS public.sdk_instance_execution_types;

-- migrate:down

CREATE TABLE public.sdk_instance_execution_types (
    project_id text NOT NULL,
    instance_id text NOT NULL,
    execution_key text NOT NULL,
    environment public.environment NOT NULL,
    last_seen_at timestamp with time zone NOT NULL,
    CONSTRAINT sdk_instance_execution_types_pkey PRIMARY KEY (project_id, instance_id, execution_key),
    CONSTRAINT sdk_instance_execution_types_instance_fkey
        FOREIGN KEY (project_id, instance_id) REFERENCES public.sdk_instances (project_id, instance_id) ON DELETE CASCADE,
    CONSTRAINT sdk_instance_execution_types_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX sdk_instance_execution_types_project_env_key_idx
    ON public.sdk_instance_execution_types (project_id, environment, execution_key, last_seen_at DESC);
