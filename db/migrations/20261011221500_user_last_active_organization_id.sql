-- migrate:up

ALTER TABLE public."user"
    ADD COLUMN "lastActiveOrganizationId" text;

-- migrate:down

ALTER TABLE public."user"
    DROP COLUMN IF EXISTS "lastActiveOrganizationId";
