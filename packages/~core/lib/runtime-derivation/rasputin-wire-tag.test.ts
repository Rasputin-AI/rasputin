import { describe, expect, test } from 'bun:test';
import {
	isRasputinTaggedValue,
	RASPUTIN_WIRE_TAG,
	rasputinRedacted,
	rasputinUnknown,
} from './rasputin-wire-tag';

describe('rasputin-wire-tag', () => {
	test('JSON form is legal for PostgreSQL jsonb', () => {
		expect(JSON.stringify(rasputinRedacted())).not.toContain('\\u0000');
		expect(RASPUTIN_WIRE_TAG.includes('\u0000')).toBe(false);
	});

	test('recognizes tagged holes', () => {
		expect(isRasputinTaggedValue(rasputinUnknown())).toBe(true);
		expect(isRasputinTaggedValue(rasputinRedacted())).toBe(true);
		expect(isRasputinTaggedValue([RASPUTIN_WIRE_TAG, 'not-a-kind'])).toBe(false);
		expect(isRasputinTaggedValue(['\u0000rasputin', 'redacted'])).toBe(false);
	});
});
