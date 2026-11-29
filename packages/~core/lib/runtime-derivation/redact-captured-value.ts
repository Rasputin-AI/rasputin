import { isRecord } from '~utils/is-record';
import { RASPUTIN_REDACTED } from '../../constants/rasputin-redacted';

const BROWSER_CAPTURE_KINDS = [
	'primitive',
	'null',
	'undefined',
	'hole',
	'bigint',
	'redacted',
	'accessor',
	'circular',
	'shared',
	'opaque',
	'struct',
] as const;

const BROWSER_CAPTURE_KIND_SET: ReadonlySet<string> = new Set(BROWSER_CAPTURE_KINDS);

export const isKnownBrowserCapture = (value: Record<string, unknown>): boolean =>
	typeof value.kind === 'string' && BROWSER_CAPTURE_KIND_SET.has(value.kind);

export const redactCapturedValue = (value: unknown): unknown => {
	if (
		isRecord(value) &&
		typeof value.kind === 'string' &&
		(isKnownBrowserCapture(value) || !('__rasputin_type' in value))
	) {
		return { kind: 'redacted' };
	}
	return RASPUTIN_REDACTED;
};
