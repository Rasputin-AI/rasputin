-- migrate:up

CREATE TABLE public.signup_allowlist (
    email text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT signup_allowlist_pkey PRIMARY KEY (email)
);

-- migrate:down

DROP TABLE IF EXISTS public.signup_allowlist;
