-- migrate:up

ALTER TABLE public.subscription
    ADD COLUMN "planChangedAt" timestamptz;

-- migrate:down

ALTER TABLE public.subscription
    DROP COLUMN IF EXISTS "planChangedAt";
