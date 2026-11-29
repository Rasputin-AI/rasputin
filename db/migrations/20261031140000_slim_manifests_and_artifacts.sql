-- migrate:up

UPDATE public.instrumentation_manifests
SET content = jsonb_set(
    jsonb_set(
        content - 'destructures',
        '{functions}',
        COALESCE((
            SELECT jsonb_agg(
                CASE
                    WHEN jsonb_typeof(item->'source') = 'object'
                    THEN jsonb_set(item, '{source}', (item->'source') - 'line' - 'column') - 'params'
                    ELSE item - 'params'
                END
            )
            FROM jsonb_array_elements(COALESCE(content->'functions', '[]'::jsonb)) item
        ), '[]'::jsonb)
    ),
    '{callSites}',
    COALESCE((
        SELECT jsonb_agg(item - 'argIdentifiers' - 'source')
        FROM jsonb_array_elements(COALESCE(content->'callSites', '[]'::jsonb)) item
    ), '[]'::jsonb)
);

UPDATE public.browser_artifacts
SET content = jsonb_set(
    jsonb_set(
        jsonb_set(
            content - 'expressionSites' - 'classification' - 'verificationFailed' - 'destructures',
            '{functions}',
            COALESCE((
                SELECT jsonb_agg(item - 'filePath')
                FROM jsonb_array_elements(COALESCE(content->'functions', '[]'::jsonb)) item
            ), '[]'::jsonb)
        ),
        '{callSites}',
        COALESCE((
            SELECT jsonb_agg(
                item - 'argIdentifiers' - 'packageName' - 'packageRelativePath' - 'repositoryPath'
            )
            FROM jsonb_array_elements(COALESCE(content->'callSites', '[]'::jsonb)) item
        ), '[]'::jsonb)
    ),
    '{identities}',
    COALESCE((
        SELECT jsonb_agg(
            jsonb_strip_nulls(jsonb_build_object(
                'compactId', item->'compactId',
                'functionId', item->'functionId',
                'moduleIndex', item->'moduleIndex',
                'planIndex', item->'planIndex'
            ))
        )
        FROM jsonb_array_elements(COALESCE(content->'identities', '[]'::jsonb)) item
    ), '[]'::jsonb)
);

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
                    src->>'repositoryPath' AS path,
                    src->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'functions', '[]'::jsonb)) item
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
                    item->>'repositoryPath' AS path,
                    item->>'repositoryPath' AS repo
                FROM jsonb_array_elements(coalesce(content->'functions', '[]'::jsonb)) item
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

-- migrate:down

-- Stripped jsonb keys cannot be restored.
