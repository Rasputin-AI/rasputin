-- migrate:up
ALTER TABLE investigations
    ALTER COLUMN related_error_group_ids DROP DEFAULT;

ALTER TABLE investigations
    ALTER COLUMN related_error_group_ids TYPE jsonb
    USING '[]'::jsonb;

ALTER TABLE investigations
    ALTER COLUMN related_error_group_ids SET DEFAULT '[]'::jsonb;

-- migrate:down
ALTER TABLE investigations
    ALTER COLUMN related_error_group_ids DROP DEFAULT;

ALTER TABLE investigations
    ALTER COLUMN related_error_group_ids TYPE text[]
    USING '{}'::text[];

ALTER TABLE investigations
    ALTER COLUMN related_error_group_ids SET DEFAULT '{}'::text[];
