import { describe, expect, test } from 'bun:test';
import { RASPUTIN_REDACTED } from '../../constants/rasputin-redacted';
import { capturedValueCompleteness } from './captured-value-markers';
import {
	rasputinOmitted,
	rasputinRedacted,
	rasputinTruncated,
	rasputinUnavailable,
} from './rasputin-wire-tag';

describe('capturedValueCompleteness', () => {
	test('complete primitives and structs are exact', () => {
		expect(capturedValueCompleteness(123)).toBe('exact');
		expect(capturedValueCompleteness({ kind: 'primitive', value: 'Avery' })).toBe('exact');
		expect(
			capturedValueCompleteness({
				kind: 'struct',
				entries: [
					{ key: 'id', value: { kind: 'primitive', value: 123 } },
					{ key: 'name', value: { kind: 'primitive', value: 'Avery' } },
				],
			}),
		).toBe('exact');
	});

	test('truncated browser structs are partial, never exact', () => {
		expect(
			capturedValueCompleteness({
				kind: 'struct',
				entries: [
					{ key: 'id', value: { kind: 'primitive', value: 123 } },
					{ key: 'name', value: { kind: 'primitive', value: 'Avery' } },
				],
				truncated: true,
				reason: 'wide_object',
			}),
		).toBe('partial');
		expect(
			capturedValueCompleteness({
				kind: 'struct',
				entries: [],
				truncated: true,
				reason: 'omitted_symbols',
			}),
		).toBe('partial');
		expect(
			capturedValueCompleteness({
				kind: 'primitive',
				value: 'hello…',
				truncated: true,
				originalLength: 80,
			}),
		).toBe('partial');
	});

	test('nested truncation and unavailability propagate as partial', () => {
		expect(
			capturedValueCompleteness({
				kind: 'struct',
				entries: [
					{
						key: 'user',
						value: {
							kind: 'struct',
							entries: [{ key: 'id', value: { kind: 'primitive', value: 1 } }],
							truncated: true,
							reason: 'max_keys',
						},
					},
				],
			}),
		).toBe('partial');
		expect(
			capturedValueCompleteness({
				kind: 'struct',
				entries: [{ key: 'body', value: { kind: 'opaque', jsType: 'object' } }],
			}),
		).toBe('partial');
		expect(
			capturedValueCompleteness({
				id: 1,
				nested: { __rasputin_truncated: true, value: 'ab' },
			}),
		).toBe('partial');
	});

	test('array holes are exact and stay distinct from captured undefined', () => {
		expect(capturedValueCompleteness({ kind: 'hole' })).toBe('exact');
		expect(capturedValueCompleteness({ kind: 'undefined' })).toBe('exact');
		expect(
			capturedValueCompleteness({
				kind: 'struct',
				array: true,
				entries: [
					{ key: '0', value: { kind: 'primitive', value: 1 } },
					{ key: '1', value: { kind: 'hole' } },
					{ key: '2', value: { kind: 'primitive', value: 3 } },
				],
			}),
		).toBe('exact');
	});

	test('missing and opaque values are unavailable', () => {
		expect(capturedValueCompleteness(undefined)).toBe('unavailable');
		expect(capturedValueCompleteness(rasputinOmitted())).toBe('unavailable');
		expect(capturedValueCompleteness(rasputinUnavailable('no_plan'))).toBe('unavailable');
		expect(capturedValueCompleteness({ kind: 'opaque', jsType: 'object' })).toBe('unavailable');
		expect(capturedValueCompleteness({ kind: 'accessor' })).toBe('unavailable');
		expect(capturedValueCompleteness({ __rasputin_type: 'omitted' })).toBe('unavailable');
	});

	test('a redacted child makes the parent partial', () => {
		expect(capturedValueCompleteness(RASPUTIN_REDACTED)).toBe('partial');
		expect(capturedValueCompleteness(rasputinRedacted())).toBe('partial');
		expect(
			capturedValueCompleteness({
				kind: 'struct',
				entries: [
					{ key: 'id', value: { kind: 'primitive', value: 'sess_1' } },
					{ key: 'token', value: { kind: 'redacted' } },
				],
			}),
		).toBe('partial');
		expect(
			capturedValueCompleteness({
				id: 'sess_1',
				token: RASPUTIN_REDACTED,
			}),
		).toBe('partial');
	});

	test('Node truncation markers stay partial and exact Node objects stay exact', () => {
		expect(capturedValueCompleteness({ a: 1, b: 2 })).toBe('exact');
		expect(capturedValueCompleteness({ __rasputin_truncated: true, value: 'ab' })).toBe('partial');
		expect(
			capturedValueCompleteness(rasputinTruncated({ reason: 'max_length', originalLength: 80 })),
		).toBe('partial');
	});
});
