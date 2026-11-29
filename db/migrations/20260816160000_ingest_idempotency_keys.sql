-- migrate:up

CREATE TABLE public.ingest_idempotency_keys (
    key text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE ONLY public.ingest_idempotency_keys
    ADD CONSTRAINT ingest_idempotency_keys_pkey PRIMARY KEY (key);

-- migrate:down

DROP TABLE IF EXISTS public.ingest_idempotency_keys;
