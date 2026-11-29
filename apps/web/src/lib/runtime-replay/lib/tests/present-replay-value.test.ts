import { describe, expect, test } from 'bun:test';
import { RASPUTIN_REDACTED } from '~core/constants';
import {
	rasputinOmitted,
	rasputinRedacted,
	rasputinTruncated,
	rasputinUnavailable,
	rasputinUnknown,
} from '~core/lib/runtime-derivation/rasputin-wire-tag';
import { replayValueSummary } from '~core/lib/runtime-replay';
import {
	presentedReplayValueClass,
	presentedReplayValueExpandable,
	presentedReplayValuePreview,
} from '../format-presented-replay-value';
import { presentReplayBinding, presentReplayValue } from '../present-replay-value';

const previewOf = (value: unknown) => presentedReplayValuePreview(presentReplayValue(value));

describe('presentReplayValue', () => {
	test('maps redacted string and tagged redacted', () => {
		expect(presentReplayValue(RASPUTIN_REDACTED)).toEqual({
			status: 'redacted',
			preview: RASPUTIN_REDACTED,
		});
		expect(presentReplayValue(rasputinRedacted()).status).toBe('redacted');
		expect(previewOf(RASPUTIN_REDACTED)).toBe(RASPUTIN_REDACTED);
	});

	test('maps omitted and truncated as partial, not as JavaScript undefined', () => {
		expect(presentReplayValue(rasputinOmitted())).toEqual({
			status: 'omitted',
			preview: 'omitted',
		});
		expect(presentReplayValue(undefined)).toEqual({
			status: 'omitted',
			preview: 'omitted',
		});
		expect(presentReplayValue({ __rasputin_type: 'omitted' })).toEqual({
			status: 'omitted',
			preview: 'omitted',
		});
		expect(
			presentReplayValue({ __rasputin_type: 'omitted', __reason: 'process_memory_budget' }),
		).toEqual({
			status: 'omitted',
			preview: 'omitted (memory budget)',
		});
		const truncated = presentReplayValue(
			rasputinTruncated({ reason: 'max_length', originalLength: 80, value: 'hello…' }),
		);
		expect(truncated.status).toBe('partial');
		expect(truncated.note).toBeUndefined();
		expect(truncated.detail).toContain('truncated');
		expect(truncated.primitive).toBe('hello…');
	});

	test('maps unavailable and unknown distinctly from captured undefined', () => {
		expect(presentReplayValue({ __rasputin_type: 'undefined' })).toEqual({
			status: 'known',
			type: 'undefined',
		});
		expect(presentReplayValue(rasputinUnavailable('no_plan'))).toMatchObject({
			status: 'unavailable',
			note: 'Could not determine this value',
			detail: 'no_plan',
		});
		expect(presentReplayValue(rasputinUnknown())).toMatchObject({
			status: 'unavailable',
			note: 'Could not determine this value',
			detail: 'unknown',
		});
	});

	test('unwraps browser captured-value envelopes', () => {
		expect(presentReplayValue({ kind: 'primitive', value: 'Avery Chen' })).toEqual({
			status: 'known',
			type: 'string',
			primitive: 'Avery Chen',
		});
		expect(presentReplayValue({ kind: 'primitive', value: true })).toEqual({
			status: 'known',
			type: 'boolean',
			primitive: true,
		});
		expect(presentReplayValue({ kind: 'null' })).toEqual({
			status: 'known',
			type: 'null',
			primitive: null,
		});
		expect(presentReplayValue({ kind: 'undefined' })).toEqual({
			status: 'known',
			type: 'undefined',
		});
		expect(presentReplayValue({ kind: 'opaque', jsType: 'function' })).toEqual({
			status: 'known',
			type: 'function',
			preview: 'ƒ',
		});
		expect(presentReplayValue({ kind: 'opaque', jsType: 'object' })).toEqual({
			status: 'unavailable',
			type: 'object',
			preview: 'Object · unavailable',
			detail: 'opaque',
		});
		expect(presentReplayValue({ kind: 'opaque', jsType: 'object', array: true })).toEqual({
			status: 'unavailable',
			type: 'array',
			preview: 'Array · unavailable',
			detail: 'opaque',
		});
		expect(
			presentReplayValue({
				kind: 'struct',
				entries: [],
				truncated: true,
				reason: 'omitted_symbols',
			}),
		).toMatchObject({
			status: 'partial',
			type: 'object',
			detail: 'omitted symbols',
		});
		expect(
			presentReplayValue({
				kind: 'struct',
				entries: [
					{ key: 'id', value: { kind: 'primitive', value: 123 } },
					{ key: 'name', value: { kind: 'primitive', value: 'Avery' } },
				],
				truncated: true,
				reason: 'wide_object',
			}).status,
		).toBe('partial');
		expect(
			presentedReplayValueExpandable(presentReplayValue({ kind: 'opaque', jsType: 'object' })),
		).toBe(false);
		expect(
			presentReplayValue({
				kind: 'struct',
				entries: [
					{ key: 'name', value: { kind: 'primitive', value: 'Avery Chen' } },
					{ key: 'type', value: { kind: 'primitive', value: 'INDIVIDUAL' } },
				],
			}),
		).toEqual({
			status: 'known',
			type: 'object',
			entries: [
				{ key: 'name', value: { status: 'known', type: 'string', primitive: 'Avery Chen' } },
				{ key: 'type', value: { status: 'known', type: 'string', primitive: 'INDIVIDUAL' } },
			],
		});
		expect(
			presentedReplayValueExpandable(
				presentReplayValue({
					kind: 'struct',
					entries: [{ key: 'name', value: { kind: 'primitive', value: 'Avery Chen' } }],
				}),
			),
		).toBe(true);
		expect(
			presentReplayValue({
				kind: 'struct',
				entries: [],
				truncated: true,
				reason: 'wide_object',
			}),
		).toMatchObject({
			status: 'partial',
			type: 'object',
			detail: 'wide object',
		});
		expect(
			presentReplayValue({
				kind: 'primitive',
				value: '0x000',
				truncated: true,
				originalLength: 42,
			}),
		).toMatchObject({
			status: 'partial',
			type: 'string',
			primitive: '0x000',
			detail: 'truncated (42)',
		});
	});

	test('maps Error, ErrorReference, accessor, and circular markers', () => {
		expect(
			presentReplayValue({ __rasputin_type: 'Error', name: 'TypeError', message: 'bad' }),
		).toEqual({
			status: 'known',
			type: 'error',
			errorName: 'TypeError',
			errorMessage: 'bad',
		});
		expect(presentReplayValue({ __rasputin_type: 'ErrorReference', callId: 4 })).toMatchObject({
			status: 'known',
			type: 'error',
			preview: 'same error as call 4',
		});
		expect(presentReplayValue({ __rasputin_type: 'accessor' })).toMatchObject({
			status: 'unavailable',
			preview: 'Accessor · not evaluated',
			detail: 'accessor',
		});
		expect(presentReplayValue({ __rasputin_type: 'circular' })).toMatchObject({
			status: 'known',
			preview: 'Circular reference',
		});
		expect(presentReplayValue({ kind: 'accessor' })).toMatchObject({
			status: 'unavailable',
			preview: 'Accessor · not evaluated',
			detail: 'accessor',
		});
		expect(presentReplayValue({ kind: 'circular' })).toMatchObject({
			status: 'known',
			preview: 'Circular reference',
		});
		expect(presentReplayValue({ kind: 'shared' })).toMatchObject({
			status: 'known',
			preview: 'Shared reference',
		});
		expect(presentReplayValue({ __rasputin_type: 'Error' })).toMatchObject({
			status: 'unavailable',
			type: 'error',
			detail: 'unknown',
		});
		expect(presentReplayValue({ __rasputin_type: 'Error' })).not.toMatchObject({
			errorName: 'Error',
			errorMessage: '',
		});
	});

	test('array holes present as empty, never as known undefined', () => {
		expect(presentReplayValue({ kind: 'hole' })).toEqual({
			status: 'known',
			preview: 'empty',
			detail: 'hole',
		});
		expect(presentReplayValue({ kind: 'undefined' })).toEqual({
			status: 'known',
			type: 'undefined',
		});
		const sparse = presentReplayValue({
			kind: 'struct',
			array: true,
			entries: [
				{ key: '0', value: { kind: 'primitive', value: 1 } },
				{ key: '1', value: { kind: 'hole' } },
				{ key: '2', value: { kind: 'primitive', value: 3 } },
			],
		});
		expect(sparse).toMatchObject({
			status: 'known',
			type: 'array',
			length: 3,
		});
		expect(sparse.items?.[1]).toEqual({ status: 'known', preview: 'empty', detail: 'hole' });
		expect(sparse.items?.[1]?.type).not.toBe('undefined');
		expect(presentedReplayValuePreview(sparse.items?.[1] ?? { status: 'known' })).toBe('empty');
		expect(presentedReplayValuePreview(sparse.items?.[1] ?? { status: 'known' })).not.toBe(
			'undefined',
		);

		const explicit = presentReplayValue({
			kind: 'struct',
			array: true,
			entries: [
				{ key: '0', value: { kind: 'primitive', value: 1 } },
				{ key: '1', value: { kind: 'undefined' } },
				{ key: '2', value: { kind: 'primitive', value: 3 } },
			],
		});
		expect(explicit.items?.[1]).toEqual({ status: 'known', type: 'undefined' });
		expect(presentedReplayValuePreview(explicit.items?.[1] ?? { status: 'known' })).toBe(
			'undefined',
		);
	});

	test('marks nested holes as partial on the parent', () => {
		const presented = presentReplayValue({ user: { id: 1, secret: rasputinOmitted() } });
		expect(presented.status).toBe('partial');
		expect(presented.entries?.[0]?.value.entries?.[1]?.value.status).toBe('omitted');
	});

	test('a redacted child makes the parent partial', () => {
		const presented = presentReplayValue({
			id: 'sess_1',
			token: RASPUTIN_REDACTED,
			userId: 'user_1',
		});
		expect(presented.status).toBe('partial');
		expect(presented.note).toBeUndefined();
		expect(presented.entries?.[1]?.value).toEqual({
			status: 'redacted',
			preview: RASPUTIN_REDACTED,
		});
		expect(presentedReplayValuePreview(presented)).toBe('Object · partial');
		expect(
			presentReplayBinding({
				name: 'session',
				value: { id: 'sess_1', token: rasputinRedacted() },
				origin: 'captured',
				completeness: 'partial',
			}).status,
		).toBe('partial');
	});
});

describe('presentedReplayValuePreview', () => {
	test('collapsed objects show Object instead of a field sneak peek', () => {
		const presented = presentReplayValue({ body: { cartId: 'cart_123' }, nested: 1 });
		expect(presentedReplayValuePreview(presented)).toBe('Object');
	});

	test('named instances keep their class name instead of Object', () => {
		expect(
			presentedReplayValuePreview(
				presentReplayValue({
					__rasputin_type: 'instance',
					__rasputin_class: 'SelectQueryBuilder',
					query: 'select *',
				}),
			),
		).toBe('SelectQueryBuilder');
		expect(
			presentedReplayValuePreview(presentReplayValue({ __rasputin_type: 'ServerResponse' })),
		).toBe('ServerResponse');
		expect(
			presentReplayValue({
				__rasputin_type: 'instance',
				__rasputin_class: 'SelectQueryBuilder',
				query: 'select *',
			}).entries,
		).toEqual([
			{ key: 'query', value: { status: 'known', type: 'string', primitive: 'select *' } },
		]);
	});

	test('arrays show Array length, not item contents', () => {
		expect(presentedReplayValuePreview(presentReplayValue([1, 2, 3]))).toBe('Array(3)');
		expect(
			presentedReplayValuePreview(
				presentReplayValue({ kind: 'opaque', jsType: 'object', array: true }),
			),
		).toBe('Array · unavailable');
		expect(presentedReplayValuePreview({ status: 'known', type: 'array' })).toBe('Array');
	});

	test('Date markers show the type and ISO timestamp', () => {
		const presented = presentReplayValue({
			__rasputin_type: 'Date',
			value: '2026-08-24T15:02:20.532Z',
		});
		expect(presentedReplayValuePreview(presented)).toBe('Date 2026-08-24T15:02:20.532Z');
		expect(presented.status).toBe('known');
		expect(presented.note).toBeUndefined();
		expect(
			presentReplayBinding({
				name: 'createdAt',
				value: { __rasputin_type: 'Date', value: '2026-08-24T15:02:20.532Z' },
				origin: 'captured',
				completeness: 'partial',
			}).note,
		).toBeUndefined();
	});

	test('instance and Map markers honor __rasputin_truncated when kept fields are complete', () => {
		const instance = presentReplayValue({
			__rasputin_type: 'instance',
			__rasputin_class: 'Wallet',
			id: 1,
			__rasputin_truncated: true,
			__reason: 'max_serialized_value_bytes',
		});
		expect(instance.status).toBe('partial');
		expect(instance.note).toBeUndefined();
		expect(instance.preview).toBe('Wallet');
		expect(presentedReplayValuePreview(instance)).toBe('Wallet · partial');
		expect(instance.entries).toEqual([
			{ key: 'id', value: { status: 'known', type: 'number', primitive: 1 } },
		]);

		const map = presentReplayValue({
			__rasputin_type: 'Map',
			entries: [['k', 'v']],
			__rasputin_truncated: true,
			__reason: 'max_serialized_value_bytes',
			__original_length: 8,
		});
		expect(map.status).toBe('partial');
		expect(map.detail).toBe('truncated (8)');
		expect(map.preview).toBe('Map');
	});

	test('maxDepth stubs are not labeled Object', () => {
		const stub = presentReplayValue({ __rasputin_truncated: true, __reason: 'max_depth' });
		expect(stub.status).toBe('partial');
		expect(stub.note).toBeUndefined();
		expect(stub.detail).toBe('max_depth');
		expect(presentedReplayValuePreview(stub)).toBe('max depth');
		expect(
			presentedReplayValuePreview(
				presentReplayValue({
					__rasputin_truncated: true,
					__reason: 'max_array_elements',
					__original_length: 1001,
				}),
			),
		).toBe('max array elements (1001)');
		expect(presentedReplayValuePreview(presentReplayValue({ __rasputin_type: 'Date' }))).toBe(
			'Date',
		);
	});
});

describe('presentedReplayValueClass', () => {
	test('strings and numbers use the info color', () => {
		expect(presentedReplayValueClass(presentReplayValue('cart_123'))).toBe('text-pill-info-fg');
		expect(presentedReplayValueClass(presentReplayValue(84.5))).toBe('text-pill-info-fg');
	});

	test('objects and arrays stay muted', () => {
		expect(presentedReplayValueClass(presentReplayValue({ a: 1 }))).toBe('text-foreground-lighter');
		expect(presentedReplayValueClass(presentReplayValue([1]))).toBe('text-foreground-lighter');
	});

	test('omitted values are muted and labeled omitted, not undefined', () => {
		expect(presentedReplayValuePreview(presentReplayValue(undefined))).toBe('omitted');
		expect(presentedReplayValuePreview(presentReplayValue(rasputinOmitted()))).toBe('omitted');
		expect(presentedReplayValueClass(presentReplayValue(undefined))).toBe(
			'text-foreground-lighter',
		);
		expect(presentedReplayValuePreview(presentReplayValue({ __rasputin_type: 'undefined' }))).toBe(
			'undefined',
		);
	});
});

describe('compact replay labels', () => {
	test('exact empty collections and known array length stay compact', () => {
		expect(previewOf({ kind: 'struct', entries: [] })).toBe('{}');
		expect(previewOf({})).toBe('{}');
		expect(previewOf({ kind: 'struct', array: true, entries: [] })).toBe('[]');
		expect(previewOf([])).toBe('[]');
		expect(
			previewOf({
				kind: 'struct',
				array: true,
				entries: [
					{ key: '0', value: { kind: 'primitive', value: 1 } },
					{ key: '1', value: { kind: 'primitive', value: 2 } },
				],
			}),
		).toBe('Array(2)');
		expect(previewOf([1, 2, 3])).toBe('Array(3)');
		expect(previewOf({ kind: 'opaque', jsType: 'function' })).toBe('ƒ');
	});

	test('keeps known outer structure when a child is unavailable', () => {
		const response = {
			kind: 'struct',
			entries: [
				{ key: 'success', value: { kind: 'primitive', value: true } },
				{ key: 'recipient', value: { kind: 'opaque', jsType: 'object' } },
			],
		};
		const presented = presentReplayValue(response);
		expect(presented.status).toBe('partial');
		expect(presented.note).toBeUndefined();
		expect(presentedReplayValuePreview(presented)).toBe('Object · partial');
		expect(presented.entries?.[0]).toEqual({
			key: 'success',
			value: { status: 'known', type: 'boolean', primitive: true },
		});
		expect(presentedReplayValuePreview(presented.entries?.[1]?.value ?? { status: 'known' })).toBe(
			'Object · unavailable',
		);
		expect(presentedReplayValueExpandable(presented)).toBe(true);
	});

	test('UI preview and agent summary agree on exact, partial, and unavailable', () => {
		const cases: { value: unknown; label: string }[] = [
			{ value: { kind: 'struct', entries: [] }, label: '{}' },
			{ value: { kind: 'struct', array: true, entries: [] }, label: '[]' },
			{ value: { kind: 'opaque', jsType: 'object' }, label: 'Object · unavailable' },
			{ value: { kind: 'opaque', jsType: 'object', array: true }, label: 'Array · unavailable' },
			{ value: { kind: 'accessor' }, label: 'Accessor · not evaluated' },
			{ value: { kind: 'opaque', jsType: 'function' }, label: 'ƒ' },
			{ value: { kind: 'circular' }, label: 'Circular reference' },
			{ value: { kind: 'shared' }, label: 'Shared reference' },
			{ value: { kind: 'redacted' }, label: RASPUTIN_REDACTED },
			{ value: { kind: 'hole' }, label: 'empty' },
			{ value: { kind: 'undefined' }, label: 'undefined' },
			{ value: undefined, label: 'omitted' },
			{
				value: {
					kind: 'struct',
					entries: [
						{ key: 'success', value: { kind: 'primitive', value: true } },
						{ key: 'recipient', value: { kind: 'opaque', jsType: 'object' } },
					],
				},
				label: 'Object · partial',
			},
			{
				value: {
					kind: 'struct',
					entries: [{ key: 'id', value: { kind: 'primitive', value: 1 } }],
					truncated: true,
					reason: 'wide_object',
				},
				label: 'Object · partial',
			},
			{
				value: {
					__rasputin_truncated: true,
					__reason: 'max_array_elements',
					__original_length: 1001,
				},
				label: 'max array elements (1001)',
			},
		];
		for (const { value, label } of cases) {
			expect(previewOf(value)).toBe(label);
			expect(replayValueSummary(value)).toBe(label);
		}
	});
});
