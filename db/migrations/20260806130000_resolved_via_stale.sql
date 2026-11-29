-- migrate:up

ALTER TYPE public.resolved_via ADD VALUE 'stale';

-- migrate:down
