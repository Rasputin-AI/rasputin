-- migrate:up
ALTER TYPE public.frame_resolution ADD VALUE IF NOT EXISTS 'partial';

-- migrate:down
-- PostgreSQL cannot drop individual enum values without recreating the type.
