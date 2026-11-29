/**
 * Unknown and truncated derivation data must not look like ordinary application objects.
 * A tagged tuple whose first element is a Private Use Area brand cannot collide with JSON
 * that customer code would reasonably produce.
 * PostgreSQL jsonb cannot store U+0000 (SQLSTATE 22P05), so this is not a NUL prefix.
 * ⚠️ DERIVATION LOCKSTEP with SDK `core/src/derivation/rasputin-wire-tag.ts`.
 */
export const RASPUTIN_WIRE_TAG = '\uE000rasputin' as const;

export type RasputinTaggedUnknown = readonly [typeof RASPUTIN_WIRE_TAG, 'unknown'];
export type RasputinTaggedUnavailable = readonly [typeof RASPUTIN_WIRE_TAG, 'unavailable', string];
export type RasputinTaggedOmitted = readonly [typeof RASPUTIN_WIRE_TAG, 'omitted'];
export type RasputinTaggedRedacted = readonly [typeof RASPUTIN_WIRE_TAG, 'redacted'];
export type RasputinTaggedTruncated = readonly [
	typeof RASPUTIN_WIRE_TAG,
	'truncated',
	{
		reason: string;
		originalLength?: number;
		capturedCount?: number;
		omittedCount?: number;
		value?: unknown;
	},
];

export type RasputinTaggedValue =
	| RasputinTaggedUnknown
	| RasputinTaggedUnavailable
	| RasputinTaggedOmitted
	| RasputinTaggedRedacted
	| RasputinTaggedTruncated;

export const rasputinUnknown = (): RasputinTaggedUnknown => [RASPUTIN_WIRE_TAG, 'unknown'];

export const rasputinUnavailable = (reason: string): RasputinTaggedUnavailable => [
	RASPUTIN_WIRE_TAG,
	'unavailable',
	reason,
];

export const rasputinOmitted = (): RasputinTaggedOmitted => [RASPUTIN_WIRE_TAG, 'omitted'];

export const rasputinRedacted = (): RasputinTaggedRedacted => [RASPUTIN_WIRE_TAG, 'redacted'];

export const rasputinTruncated = (payload: RasputinTaggedTruncated[2]): RasputinTaggedTruncated => [
	RASPUTIN_WIRE_TAG,
	'truncated',
	payload,
];

export const isRasputinTaggedValue = (value: unknown): value is RasputinTaggedValue => {
	if (!Array.isArray(value) || value.length < 2 || value[0] !== RASPUTIN_WIRE_TAG) return false;
	const kind = value[1];
	return (
		kind === 'unknown' ||
		kind === 'unavailable' ||
		kind === 'omitted' ||
		kind === 'redacted' ||
		kind === 'truncated'
	);
};

export const rasputinTagKind = (value: unknown): RasputinTaggedValue[1] | undefined => {
	return isRasputinTaggedValue(value) ? value[1] : undefined;
};
