-- migrate:up

ALTER TABLE public.execution_types
    ADD COLUMN id text DEFAULT (gen_random_uuid())::text NOT NULL;

ALTER TABLE public.execution_types
    ADD CONSTRAINT execution_types_id_key UNIQUE (id);

-- migrate:down

ALTER TABLE public.execution_types
    DROP CONSTRAINT execution_types_id_key;

ALTER TABLE public.execution_types
    DROP COLUMN id;
