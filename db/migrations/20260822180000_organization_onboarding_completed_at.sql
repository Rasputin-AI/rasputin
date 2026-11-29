-- migrate:up

ALTER TABLE public.organization
    ADD COLUMN onboarding_completed_at timestamp with time zone;

UPDATE public.organization
SET onboarding_completed_at = CURRENT_TIMESTAMP
WHERE EXISTS (
    SELECT 1
    FROM public.project
    WHERE project.organization_id = organization.id
);

-- migrate:down

ALTER TABLE public.organization
    DROP COLUMN IF EXISTS onboarding_completed_at;
