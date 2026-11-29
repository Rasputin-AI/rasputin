-- migrate:up
UPDATE public.project_integration
SET
    config = config - 'root_path',
    updated_at = CURRENT_TIMESTAMP
WHERE kind = 'github'
  AND config ? 'root_path';

-- migrate:down
UPDATE public.project_integration
SET
    config = jsonb_set(config, '{root_path}', 'null'::jsonb, true),
    updated_at = CURRENT_TIMESTAMP
WHERE kind = 'github'
  AND NOT (config ? 'root_path');
