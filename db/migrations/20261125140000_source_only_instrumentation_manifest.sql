-- migrate:up

UPDATE public.instrumentation_manifests
SET
    schema_version = 4,
    content = jsonb_strip_nulls(jsonb_build_object(
        'sourceRoots', content->'sourceRoots',
        'sources', COALESCE((
            SELECT jsonb_agg(src ORDER BY src->>'packageName' NULLS FIRST, src->>'packageRelativePath')
            FROM (
                SELECT DISTINCT ON (
                    coalesce(src->>'packageName', ''),
                    src->>'packageRelativePath'
                )
                    jsonb_strip_nulls(jsonb_build_object(
                        'packageName', NULLIF(src->>'packageName', ''),
                        'packageRelativePath', src->>'packageRelativePath',
                        'repositoryPath', src->>'repositoryPath'
                    )) AS src
                FROM jsonb_array_elements(
                    CASE
                        WHEN jsonb_typeof(content->'sources') = 'array' THEN content->'sources'
                        ELSE coalesce(content->'functions', '[]'::jsonb)
                    END
                ) item
                CROSS JOIN LATERAL (
                    SELECT CASE
                        WHEN item ? 'packageRelativePath' THEN item
                        ELSE coalesce(item->'source', '{}'::jsonb)
                    END AS src
                ) s
                WHERE src->>'packageRelativePath' IS NOT NULL
                ORDER BY coalesce(src->>'packageName', ''), src->>'packageRelativePath'
            ) unique_sources
        ), '[]'::jsonb)
    )),
    path_index = jsonb_strip_nulls(jsonb_build_object(
        'sourceRoots', coalesce(content->'sourceRoots', path_index->'sourceRoots'),
        'paths', COALESCE((
            SELECT jsonb_object_agg(pkg, files)
            FROM (
                SELECT pkg, jsonb_object_agg(path, repo) AS files
                FROM (
                    SELECT
                        coalesce(src->>'packageName', '') AS pkg,
                        src->>'packageRelativePath' AS path,
                        src->>'repositoryPath' AS repo
                    FROM jsonb_array_elements(
                        CASE
                            WHEN jsonb_typeof(content->'sources') = 'array' THEN content->'sources'
                            ELSE coalesce(content->'functions', '[]'::jsonb)
                        END
                    ) item
                    CROSS JOIN LATERAL (
                        SELECT CASE
                            WHEN item ? 'packageRelativePath' THEN item
                            ELSE coalesce(item->'source', '{}'::jsonb)
                        END AS src
                    ) s
                    WHERE src->>'repositoryPath' IS NOT NULL
                      AND src->>'packageRelativePath' IS NOT NULL
                    UNION
                    SELECT
                        coalesce(src->>'packageName', '') AS pkg,
                        src->>'repositoryPath' AS path,
                        src->>'repositoryPath' AS repo
                    FROM jsonb_array_elements(
                        CASE
                            WHEN jsonb_typeof(content->'sources') = 'array' THEN content->'sources'
                            ELSE coalesce(content->'functions', '[]'::jsonb)
                        END
                    ) item
                    CROSS JOIN LATERAL (
                        SELECT CASE
                            WHEN item ? 'packageRelativePath' THEN item
                            ELSE coalesce(item->'source', '{}'::jsonb)
                        END AS src
                    ) s
                    WHERE src->>'repositoryPath' IS NOT NULL
                ) entries
                GROUP BY pkg
            ) grouped
        ), '{}'::jsonb)
    ));

UPDATE public.instrumentation_manifests
SET path_index = '{"paths":{}}'::jsonb
WHERE path_index IS NULL;

-- migrate:down

-- Source-only content cannot be restored to functions and call sites.
