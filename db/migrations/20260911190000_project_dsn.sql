-- migrate:up

ALTER TABLE public.project
    ADD COLUMN IF NOT EXISTS allowed_origins text[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS public.project_dsns (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    project_id text NOT NULL,
    public_key text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT project_dsns_pkey PRIMARY KEY (id),
    CONSTRAINT project_dsns_public_key_key UNIQUE (public_key),
    CONSTRAINT project_dsns_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE
);

INSERT INTO public.project_dsns (project_id, public_key)
SELECT
    p.id,
    'rdn_' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
FROM public.project p
WHERE NOT EXISTS (
    SELECT 1 FROM public.project_dsns d WHERE d.project_id = p.id
);

CREATE INDEX IF NOT EXISTS project_dsns_project_id_idx
    ON public.project_dsns USING btree (project_id);

DELETE FROM public.project_api_keys WHERE kind = 'browser';

ALTER TABLE public.project_api_keys
    DROP CONSTRAINT IF EXISTS project_api_keys_kind_check;

ALTER TABLE public.project_api_keys
    DROP COLUMN IF EXISTS kind,
    DROP COLUMN IF EXISTS allowed_origins,
    DROP COLUMN IF EXISTS revoked_at;

-- migrate:down

ALTER TABLE public.project_api_keys
    ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'server',
    ADD COLUMN IF NOT EXISTS allowed_origins text[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS revoked_at timestamp with time zone;

ALTER TABLE public.project_api_keys
    DROP CONSTRAINT IF EXISTS project_api_keys_kind_check;

ALTER TABLE public.project_api_keys
    ADD CONSTRAINT project_api_keys_kind_check CHECK (kind IN ('server', 'browser'));

DROP TABLE IF EXISTS public.project_dsns;

ALTER TABLE public.project
    DROP COLUMN IF EXISTS allowed_origins;
