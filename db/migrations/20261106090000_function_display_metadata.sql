-- migrate:up

-- Display information is independent of the descriptor used for identity.
ALTER TABLE public.functions
    ADD COLUMN display_name text,
    ADD COLUMN display_path text;

-- Recover metadata already uploaded by existing SDKs.
UPDATE public.functions AS f
SET display_name = entry.value->>'name',
    display_path = COALESCE(
        entry.value->'source'->>'repositoryPath',
        entry.value->'source'->>'packageRelativePath'
    ),
    source_range = COALESCE(
        f.source_range,
        NULLIF(entry.value->'metricsDeclaration'->'source_range', 'null'::jsonb)
    )
FROM public.instrumentation_manifests AS manifest
CROSS JOIN LATERAL jsonb_array_elements(manifest.content->'functions') AS entry(value)
WHERE f.project_id = manifest.project_id
  AND f.release = manifest.release
  AND f.logical_key = entry.value->'metricsDeclaration'->>'logical_key';

-- migrate:down

ALTER TABLE public.functions
    DROP COLUMN display_name,
    DROP COLUMN display_path;
