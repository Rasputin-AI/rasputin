-- migrate:up

UPDATE public.investigations
SET evidence = COALESCE(
	(
		SELECT jsonb_agg(elem ORDER BY ordinality)
		FROM jsonb_array_elements(evidence) WITH ORDINALITY AS t(elem, ordinality)
		WHERE elem->>'event' IS DISTINCT FROM 'notification'
	),
	'[]'::jsonb
)
WHERE jsonb_typeof(evidence) = 'array'
	AND EXISTS (
		SELECT 1
		FROM jsonb_array_elements(evidence) AS elem
		WHERE elem->>'event' = 'notification'
	);

-- migrate:down

UPDATE public.investigations
SET evidence = evidence || jsonb_build_array(
	jsonb_build_object(
		'event', 'notification',
		'platform', 'discord',
		'channel_id', discord_channel_id,
		'message_id', discord_message_id
	)
)
WHERE discord_channel_id IS NOT NULL
	AND discord_message_id IS NOT NULL
	AND jsonb_typeof(evidence) = 'array'
	AND NOT EXISTS (
		SELECT 1
		FROM jsonb_array_elements(evidence) AS elem
		WHERE elem->>'event' = 'notification'
	);
