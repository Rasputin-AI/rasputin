-- migrate:up

ALTER TABLE public.browser_artifacts
    ADD COLUMN path_index jsonb;

ALTER TABLE public.instrumentation_manifests
    ADD COLUMN path_index jsonb;

UPDATE public.instrumentation_manifests
SET path_index = jsonb_strip_nulls(jsonb_build_object(
    'sourceRoots', content->'sourceRoots',
    'paths', COALESCE((
        SELECT jsonb_object_agg(pkg, files)
        FROM (
            SELECT pkg, jsonb_object_agg(path, repo) AS files
            FROM (
                SELECT
                    coalesce(src->>'packageName', '') AS pkg,
                    src->>'packageRelativePath' AS path,
                    src->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'functions', '[]'::jsonb)) item
                CROSS JOIN LATERAL (SELECT item->'source' AS src) s
                WHERE src->>'repositoryPath' IS NOT NULL
                  AND src->>'packageRelativePath' IS NOT NULL
                UNION
                SELECT
                    coalesce(src->>'packageName', '') AS pkg,
                    src->>'packageRelativePath' AS path,
                    src->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'callSites', '[]'::jsonb)) item
                CROSS JOIN LATERAL (SELECT item->'source' AS src) s
                WHERE src->>'repositoryPath' IS NOT NULL
                  AND src->>'packageRelativePath' IS NOT NULL
                UNION
                SELECT
                    coalesce(src->>'packageName', '') AS pkg,
                    src->>'packageRelativePath' AS path,
                    src->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'destructures', '[]'::jsonb)) item
                CROSS JOIN LATERAL (SELECT item->'source' AS src) s
                WHERE src->>'repositoryPath' IS NOT NULL
                  AND src->>'packageRelativePath' IS NOT NULL
                UNION
                SELECT
                    coalesce(src->>'packageName', '') AS pkg,
                    src->>'repositoryPath' AS path,
                    src->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'functions', '[]'::jsonb)) item
                CROSS JOIN LATERAL (SELECT item->'source' AS src) s
                WHERE src->>'repositoryPath' IS NOT NULL
                UNION
                SELECT
                    coalesce(src->>'packageName', '') AS pkg,
                    src->>'repositoryPath' AS path,
                    src->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'callSites', '[]'::jsonb)) item
                CROSS JOIN LATERAL (SELECT item->'source' AS src) s
                WHERE src->>'repositoryPath' IS NOT NULL
                UNION
                SELECT
                    coalesce(src->>'packageName', '') AS pkg,
                    src->>'repositoryPath' AS path,
                    src->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'destructures', '[]'::jsonb)) item
                CROSS JOIN LATERAL (SELECT item->'source' AS src) s
                WHERE src->>'repositoryPath' IS NOT NULL
            ) entries
            GROUP BY pkg
        ) grouped
    ), '{}'::jsonb)
));

UPDATE public.browser_artifacts
SET path_index = jsonb_build_object(
    'paths', COALESCE((
        SELECT jsonb_object_agg(pkg, files)
        FROM (
            SELECT pkg, jsonb_object_agg(path, repo) AS files
            FROM (
                SELECT
                    coalesce(item->>'packageName', '') AS pkg,
                    item->>'packageRelativePath' AS path,
                    item->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'functions', '[]'::jsonb)) item
                WHERE item->>'repositoryPath' IS NOT NULL
                  AND item->>'packageRelativePath' IS NOT NULL
                UNION
                SELECT
                    coalesce(item->>'packageName', '') AS pkg,
                    item->>'packageRelativePath' AS path,
                    item->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'callSites', '[]'::jsonb)) item
                WHERE item->>'repositoryPath' IS NOT NULL
                  AND item->>'packageRelativePath' IS NOT NULL
                UNION
                SELECT
                    coalesce(item->>'packageName', '') AS pkg,
                    item->>'packageRelativePath' AS path,
                    item->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'destructures', '[]'::jsonb)) item
                WHERE item->>'repositoryPath' IS NOT NULL
                  AND item->>'packageRelativePath' IS NOT NULL
                UNION
                SELECT
                    coalesce(item->>'packageName', '') AS pkg,
                    item->>'repositoryPath' AS path,
                    item->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'functions', '[]'::jsonb)) item
                WHERE item->>'repositoryPath' IS NOT NULL
                UNION
                SELECT
                    coalesce(item->>'packageName', '') AS pkg,
                    item->>'repositoryPath' AS path,
                    item->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'callSites', '[]'::jsonb)) item
                WHERE item->>'repositoryPath' IS NOT NULL
                UNION
                SELECT
                    coalesce(item->>'packageName', '') AS pkg,
                    item->>'repositoryPath' AS path,
                    item->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'destructures', '[]'::jsonb)) item
                WHERE item->>'repositoryPath' IS NOT NULL
            ) entries
            GROUP BY pkg
        ) grouped
    ), '{}'::jsonb)
);

UPDATE public.instrumentation_manifests
SET path_index = '{"paths":{}}'::jsonb
WHERE path_index IS NULL;

UPDATE public.browser_artifacts
SET path_index = '{"paths":{}}'::jsonb
WHERE path_index IS NULL;

ALTER TABLE public.browser_artifacts
    ALTER COLUMN path_index SET DEFAULT '{"paths":{}}'::jsonb,
    ALTER COLUMN path_index SET NOT NULL;

ALTER TABLE public.instrumentation_manifests
    ALTER COLUMN path_index SET DEFAULT '{"paths":{}}'::jsonb,
    ALTER COLUMN path_index SET NOT NULL;

-- migrate:down

ALTER TABLE public.browser_artifacts
    DROP COLUMN IF EXISTS path_index;

ALTER TABLE public.instrumentation_manifests
    DROP COLUMN IF EXISTS path_index;
