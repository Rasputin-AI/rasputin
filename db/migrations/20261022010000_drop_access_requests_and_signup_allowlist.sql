-- migrate:up

DROP TABLE IF EXISTS public.access_requests;
DROP TABLE IF EXISTS public.signup_allowlist;

-- migrate:down

CREATE TABLE public.signup_allowlist (
    email text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT signup_allowlist_pkey PRIMARY KEY (email)
);

CREATE TABLE public.access_requests (
    email text NOT NULL,
    message text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT access_requests_pkey PRIMARY KEY (email)
);
