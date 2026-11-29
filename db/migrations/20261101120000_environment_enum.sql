-- migrate:up

CREATE TYPE public.environment AS ENUM (
    'local',
    'staging',
    'production'
);

UPDATE public.deploys SET environment = 'production';
UPDATE public.execution_recording_activations SET environment = 'production';
UPDATE public.execution_recording_sessions SET environment = 'production';
UPDATE public.execution_recordings SET environment = 'production';
UPDATE public.execution_types SET environment = 'production';
UPDATE public.occurrences SET environment = 'production';
UPDATE public.sdk_instance_execution_types SET environment = 'production';
UPDATE public.sdk_instances SET environment = 'production';

ALTER TABLE public.deploys
    ALTER COLUMN environment DROP DEFAULT,
    ALTER COLUMN environment TYPE public.environment USING environment::public.environment,
    ALTER COLUMN environment SET DEFAULT 'production'::public.environment;

ALTER TABLE public.execution_recording_activations
    ALTER COLUMN environment TYPE public.environment USING environment::public.environment;

ALTER TABLE public.execution_recording_sessions
    ALTER COLUMN environment TYPE public.environment USING environment::public.environment;

ALTER TABLE public.execution_recordings
    ALTER COLUMN environment TYPE public.environment USING environment::public.environment;

ALTER TABLE public.execution_types
    ALTER COLUMN environment TYPE public.environment USING environment::public.environment;

ALTER TABLE public.occurrences
    ALTER COLUMN environment DROP DEFAULT,
    ALTER COLUMN environment TYPE public.environment USING environment::public.environment,
    ALTER COLUMN environment SET DEFAULT 'production'::public.environment;

ALTER TABLE public.sdk_instance_execution_types
    ALTER COLUMN environment TYPE public.environment USING environment::public.environment;

ALTER TABLE public.sdk_instances
    ALTER COLUMN environment TYPE public.environment USING environment::public.environment;

-- migrate:down

ALTER TABLE public.deploys
    ALTER COLUMN environment DROP DEFAULT,
    ALTER COLUMN environment TYPE text USING environment::text,
    ALTER COLUMN environment SET DEFAULT 'production'::text;

ALTER TABLE public.execution_recording_activations
    ALTER COLUMN environment TYPE text USING environment::text;

ALTER TABLE public.execution_recording_sessions
    ALTER COLUMN environment TYPE text USING environment::text;

ALTER TABLE public.execution_recordings
    ALTER COLUMN environment TYPE text USING environment::text;

ALTER TABLE public.execution_types
    ALTER COLUMN environment TYPE text USING environment::text;

ALTER TABLE public.occurrences
    ALTER COLUMN environment DROP DEFAULT,
    ALTER COLUMN environment TYPE text USING environment::text,
    ALTER COLUMN environment SET DEFAULT 'production'::text;

ALTER TABLE public.sdk_instance_execution_types
    ALTER COLUMN environment TYPE text USING environment::text;

ALTER TABLE public.sdk_instances
    ALTER COLUMN environment TYPE text USING environment::text;

DROP TYPE public.environment;
