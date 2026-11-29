-- migrate:up
-- Manual resolve no longer delays regression; arm at resolve time like silence/stale.
UPDATE error_groups
SET regression_armed_at = resolved_at
WHERE resolved_via = 'manual'
	AND regression_armed_at IS NOT NULL
	AND resolved_at IS NOT NULL
	AND regression_armed_at > resolved_at;

-- migrate:down
