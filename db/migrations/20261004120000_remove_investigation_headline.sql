-- migrate:up
ALTER TABLE public.investigations DROP COLUMN headline;

-- migrate:down
ALTER TABLE public.investigations ADD COLUMN headline text;
