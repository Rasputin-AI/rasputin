-- migrate:up

ALTER TABLE public.investigations DROP COLUMN evidence;
ALTER TABLE public.conversation_revisions
    ADD COLUMN kind text NOT NULL DEFAULT 'fix',
    DROP CONSTRAINT conversation_revisions_conversation_id_message_id_key,
    ADD CONSTRAINT conversation_revisions_message_kind_key UNIQUE (conversation_id, message_id, kind);

-- Keep existing fix IDs so PR references continue to point to the same patch.
CREATE TEMP TABLE report_revision_ids ON COMMIT DROP AS
SELECT id AS fix_id, gen_random_uuid()::text AS report_id FROM public.conversation_revisions;

INSERT INTO public.conversation_revisions (id, conversation_id, message_id, kind, content)
SELECT ids.report_id, r.conversation_id, r.message_id, 'report',
    jsonb_build_object('version', 1, 'report', r.content->'report')
FROM public.conversation_revisions r JOIN report_revision_ids ids ON ids.fix_id = r.id;

UPDATE public.conversation_messages m SET content = jsonb_set(m.content, '{parts}', (
    SELECT jsonb_agg(
        CASE WHEN ids.report_id IS NOT NULL THEN
            part || jsonb_build_object('revision_id', ids.report_id, 'fix_revision_id', ids.fix_id)
        ELSE part END ORDER BY ordinal
    )
    FROM jsonb_array_elements(m.content->'parts') WITH ORDINALITY AS parts(part, ordinal)
    LEFT JOIN report_revision_ids ids ON part->>'type' = 'report' AND ids.fix_id = part->>'revision_id'
))
WHERE EXISTS (
    SELECT 1 FROM jsonb_array_elements(m.content->'parts') part
    JOIN report_revision_ids ids ON part->>'type' = 'report' AND ids.fix_id = part->>'revision_id'
);

UPDATE public.conversation_revisions SET content =
    jsonb_build_object('version', 1, 'patch', content->'patch', 'base_sha', content->'base_sha')
WHERE kind = 'fix';

ALTER TABLE public.conversation_revisions
    ALTER COLUMN kind DROP DEFAULT,
    ADD CONSTRAINT conversation_revisions_kind_check CHECK (kind IN ('report', 'fix'));

-- migrate:down

-- Recombine each turn using the report and fix that existed when that turn finished.
CREATE TEMP TABLE combined_revisions ON COMMIT DROP AS
SELECT turns.id, turns.conversation_id, turns.message_id,
    jsonb_build_object('version', 1, 'report', report.content->'report',
        'patch', COALESCE(fix.content->'patch', '""'::jsonb),
        'base_sha', COALESCE(fix.content->'base_sha', '""'::jsonb)) AS content
FROM (
    SELECT conversation_id, message_id, max(position) AS position,
        (array_agg(id ORDER BY (kind = 'fix') DESC, position DESC))[1] AS id
    FROM public.conversation_revisions GROUP BY conversation_id, message_id
) turns
LEFT JOIN LATERAL (
    SELECT content FROM public.conversation_revisions
    WHERE conversation_id = turns.conversation_id AND kind = 'report' AND position <= turns.position
    ORDER BY position DESC LIMIT 1
) report ON true
LEFT JOIN LATERAL (
    SELECT content FROM public.conversation_revisions
    WHERE conversation_id = turns.conversation_id AND kind = 'fix' AND position <= turns.position
    ORDER BY position DESC LIMIT 1
) fix ON true;

UPDATE public.conversation_messages m SET content = jsonb_set(m.content, '{parts}', (
    SELECT jsonb_agg(CASE WHEN combined.id IS NOT NULL THEN
        (part - 'fix_revision_id') || jsonb_build_object('type', 'report', 'revision_id', combined.id)
        ELSE part END ORDER BY ordinal)
    FROM jsonb_array_elements(m.content->'parts') WITH ORDINALITY AS parts(part, ordinal)
    LEFT JOIN public.conversation_revisions r ON r.id = part->>'revision_id' AND part->>'type' IN ('report', 'fix')
    LEFT JOIN combined_revisions combined ON combined.conversation_id = r.conversation_id AND combined.message_id = r.message_id
))
WHERE EXISTS (
    SELECT 1 FROM jsonb_array_elements(m.content->'parts') part WHERE part->>'type' IN ('report', 'fix')
);

DELETE FROM public.conversation_revisions WHERE id NOT IN (SELECT id FROM combined_revisions);
UPDATE public.conversation_revisions r SET content = combined.content FROM combined_revisions combined WHERE r.id = combined.id;
ALTER TABLE public.conversation_revisions
    DROP CONSTRAINT conversation_revisions_message_kind_key,
    DROP COLUMN kind,
    ADD CONSTRAINT conversation_revisions_conversation_id_message_id_key UNIQUE (conversation_id, message_id);
ALTER TABLE public.investigations ADD COLUMN evidence jsonb NOT NULL DEFAULT '[]'::jsonb;
