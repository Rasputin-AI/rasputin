-- migrate:up

-- Execution-type prune used to CASCADE-delete metrics without subtracting
-- organization_metrics_storage.used_bytes. Recount from remaining rows.

UPDATE public.organization_metrics_storage
SET used_bytes = 0, paused_at = NULL;

WITH metric_bytes AS (
    SELECT p.organization_id, SUM(pg_column_size(m.*))::bigint AS used_bytes
    FROM public.function_metrics_1m AS m
    INNER JOIN public.project AS p ON p.id = m.project_id
    GROUP BY p.organization_id
    UNION ALL
    SELECT p.organization_id, SUM(pg_column_size(m.*))::bigint AS used_bytes
    FROM public.function_metrics_daily AS m
    INNER JOIN public.project AS p ON p.id = m.project_id
    GROUP BY p.organization_id
    UNION ALL
    SELECT p.organization_id, SUM(pg_column_size(m.*))::bigint AS used_bytes
    FROM public.execution_metrics_1m AS m
    INNER JOIN public.project AS p ON p.id = m.project_id
    GROUP BY p.organization_id
    UNION ALL
    SELECT p.organization_id, SUM(pg_column_size(m.*))::bigint AS used_bytes
    FROM public.execution_metrics_daily AS m
    INNER JOIN public.project AS p ON p.id = m.project_id
    GROUP BY p.organization_id
),
totals AS (
    SELECT organization_id, SUM(used_bytes)::bigint AS used_bytes
    FROM metric_bytes
    GROUP BY organization_id
)
UPDATE public.organization_metrics_storage AS storage
SET used_bytes = totals.used_bytes
FROM totals
WHERE storage.organization_id = totals.organization_id;

-- migrate:down
