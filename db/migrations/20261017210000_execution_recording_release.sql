-- migrate:up

ALTER TABLE public.execution_recordings
    ADD COLUMN release text;

UPDATE public.execution_recordings AS er
SET release = o.release
FROM public.occurrences AS o
WHERE er.occurrence_id = o.id
  AND o.release <> ''
  AND er.release IS NULL;

UPDATE public.execution_recordings AS er
SET release = si.release
FROM (
    SELECT DISTINCT ON (project_id, environment)
        project_id,
        environment,
        release
    FROM public.sdk_instances
    WHERE release IS NOT NULL AND release <> ''
    ORDER BY project_id, environment, last_seen_at DESC
) AS si
WHERE er.project_id = si.project_id
  AND er.environment = si.environment
  AND er.release IS NULL;

-- migrate:down

ALTER TABLE public.execution_recordings
    DROP COLUMN IF EXISTS release;
