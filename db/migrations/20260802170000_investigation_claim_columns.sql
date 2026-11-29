-- migrate:up

ALTER TABLE investigations
	ADD COLUMN started_at timestamptz,
	ADD COLUMN claimed_by text,
	ADD COLUMN retry_count integer NOT NULL DEFAULT 0;

-- migrate:down

ALTER TABLE investigations
	DROP COLUMN started_at,
	DROP COLUMN claimed_by,
	DROP COLUMN retry_count;
