-- migrate:up

CREATE TABLE public.access_requests (
    email text NOT NULL,
    message text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT access_requests_pkey PRIMARY KEY (email)
);

-- migrate:down

DROP TABLE IF EXISTS public.access_requests;
