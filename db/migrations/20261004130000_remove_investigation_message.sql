-- migrate:up
ALTER TABLE public.investigations DROP COLUMN message;

-- migrate:down
ALTER TABLE public.investigations ADD COLUMN message text;
