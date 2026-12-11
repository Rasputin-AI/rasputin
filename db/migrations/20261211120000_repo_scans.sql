-- migrate:up

CREATE TABLE public.repo_scans (
    id text DEFAULT (gen_random_uuid())::text NOT NULL,
    slug text NOT NULL,
    name text NOT NULL,
    repository text NOT NULL,
    commit_sha text NOT NULL,
    sdk_version text NOT NULL,
    report jsonb NOT NULL,
    scanned_at timestamp with time zone NOT NULL,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT repo_scans_pkey PRIMARY KEY (id),
    CONSTRAINT repo_scans_slug_key UNIQUE (slug)
);

-- migrate:down

DROP TABLE IF EXISTS public.repo_scans;
