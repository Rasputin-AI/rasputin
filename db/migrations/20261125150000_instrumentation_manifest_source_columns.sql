-- migrate:up

ALTER TABLE public.instrumentation_manifests
    ADD COLUMN source_roots jsonb,
    ADD COLUMN sources jsonb;

UPDATE public.instrumentation_manifests
SET
    source_roots = COALESCE(
        NULLIF(content->'sourceRoots', 'null'::jsonb),
        NULLIF(path_index->'sourceRoots', 'null'::jsonb)
    ),
    sources = CASE
        WHEN jsonb_typeof(content->'sources') = 'array' THEN content->'sources'
        ELSE '[]'::jsonb
    END;

ALTER TABLE public.instrumentation_manifests
    ALTER COLUMN sources SET DEFAULT '[]'::jsonb,
    ALTER COLUMN sources SET NOT NULL;

ALTER TABLE public.instrumentation_manifests
    DROP COLUMN content;

-- migrate:down

ALTER TABLE public.instrumentation_manifests
    ADD COLUMN content jsonb;

UPDATE public.instrumentation_manifests
SET content = jsonb_strip_nulls(jsonb_build_object(
    'sourceRoots', source_roots,
    'sources', sources
));

ALTER TABLE public.instrumentation_manifests
    ALTER COLUMN content SET NOT NULL;

ALTER TABLE public.instrumentation_manifests
    DROP COLUMN IF EXISTS source_roots,
    DROP COLUMN IF EXISTS sources;
