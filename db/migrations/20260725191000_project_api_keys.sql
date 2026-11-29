-- migrate:up

ALTER TABLE public.project DROP CONSTRAINT IF EXISTS project_api_key_hash_key;
ALTER TABLE public.project DROP COLUMN IF EXISTS api_key_hash;

CREATE TABLE public.project_api_keys (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    project_id text NOT NULL,
    api_key_hash text NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT project_api_keys_pkey PRIMARY KEY (id),
    CONSTRAINT project_api_keys_api_key_hash_key UNIQUE (api_key_hash),
    CONSTRAINT project_api_keys_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

CREATE INDEX project_api_keys_project_id_idx ON public.project_api_keys USING btree (project_id);

-- migrate:down

DROP TABLE IF EXISTS public.project_api_keys;

ALTER TABLE public.project ADD COLUMN api_key_hash text NOT NULL DEFAULT '';
ALTER TABLE public.project ADD CONSTRAINT project_api_key_hash_key UNIQUE (api_key_hash);
ALTER TABLE public.project ALTER COLUMN api_key_hash DROP DEFAULT;
