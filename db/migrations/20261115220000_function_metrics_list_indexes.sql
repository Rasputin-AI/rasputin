-- migrate:up

CREATE INDEX IF NOT EXISTS function_metrics_1m_project_env_bucket_idx
    ON public.function_metrics_1m (project_id, environment, bucket_start);

CREATE INDEX IF NOT EXISTS function_metrics_1m_project_env_execution_bucket_idx
    ON public.function_metrics_1m (project_id, environment, execution_type_id, bucket_start);

CREATE INDEX IF NOT EXISTS function_metrics_daily_project_env_bucket_idx
    ON public.function_metrics_daily (project_id, environment, bucket_start);

CREATE INDEX IF NOT EXISTS function_metrics_daily_project_env_execution_bucket_idx
    ON public.function_metrics_daily (project_id, environment, execution_type_id, bucket_start);

-- migrate:down

DROP INDEX IF EXISTS public.function_metrics_daily_project_env_execution_bucket_idx;
DROP INDEX IF EXISTS public.function_metrics_daily_project_env_bucket_idx;
DROP INDEX IF EXISTS public.function_metrics_1m_project_env_execution_bucket_idx;
DROP INDEX IF EXISTS public.function_metrics_1m_project_env_bucket_idx;
