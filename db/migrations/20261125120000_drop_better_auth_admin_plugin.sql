-- migrate:up

ALTER TABLE public."user"
    DROP COLUMN IF EXISTS role,
    DROP COLUMN IF EXISTS banned,
    DROP COLUMN IF EXISTS "banReason",
    DROP COLUMN IF EXISTS "banExpires";

ALTER TABLE public.session
    DROP COLUMN IF EXISTS "impersonatedBy";

-- migrate:down

ALTER TABLE public."user"
    ADD COLUMN role text,
    ADD COLUMN banned boolean,
    ADD COLUMN "banReason" text,
    ADD COLUMN "banExpires" timestamp with time zone;

ALTER TABLE public.session
    ADD COLUMN "impersonatedBy" text;
