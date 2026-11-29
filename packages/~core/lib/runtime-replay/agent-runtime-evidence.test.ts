import { describe, expect, test } from 'bun:test';
import { rasputinOmitted } from '../runtime-derivation/rasputin-wire-tag';
import {
	aggregateRuntimeSearchMatches,
	normalizeRuntimeFieldPattern,
	type RuntimeSearchRawMatch,
	resolveRuntimeInitialEvidenceMode,
	runtimeSearchQueriesFromErrors,
	runtimeSearchQueriesFromErrorText,
	summarizeAgentRuntimeValue,
} from './agent-runtime-evidence';

describe('normalizeRuntimeFieldPattern', () => {
	test('collapses numeric array indices', () => {
		expect(normalizeRuntimeFieldPattern('returnValue.payload[0].balance_units')).toBe(
			'returnValue.payload[*].balance_units',
		);
		expect(normalizeRuntimeFieldPattern('returnValue[12].balance_units')).toBe(
			'returnValue[*].balance_units',
		);
	});
});

describe('aggregateRuntimeSearchMatches', () => {
	test('aggregates repeated payload matches into one group per call and value', () => {
		const raw: RuntimeSearchRawMatch[] = [];
		for (let index = 0; index < 19; index++) {
			raw.push({
				call_id: 9,
				function_id: 'apps/api/handler.ts:anonymous@29:52',
				path: 'apps/api/handler.ts',
				line: 29,
				field: `returnValue.payload[${index}].balance_units`,
				value: 2,
			});
		}
		for (const value of ['1000000000', '1000000', '2000000', '3000000', '4000000']) {
			raw.push({
				call_id: 10,
				function_id: 'packages/db:findMany@1:7',
				path: 'packages/db/service.ts',
				line: 10,
				field: `returnValue[${raw.length}].balance_units`,
				value,
			});
		}

		const groups = aggregateRuntimeSearchMatches(raw);

		const handlerGroup = groups.find((group) => group.call_id === 9);
		expect(handlerGroup).toMatchObject({
			call_id: 9,
			field_pattern: 'returnValue.payload[*].balance_units',
			value_label: 'number: 2',
			match_count: 19,
			example_values: [2],
		});

		const findManyGroup = groups.find((group) => group.call_id === 10);
		expect(findManyGroup).toMatchObject({
			call_id: 10,
			field_pattern: 'returnValue[*].balance_units',
			value_label: 'string',
			value_type: 'string',
			match_count: 5,
		});
		expect(findManyGroup?.example_values).toEqual(['1000000000', '1000000', '2000000']);
		expect(handlerGroup?.completeness).toBe('exact');
		expect(findManyGroup?.completeness).toBe('exact');
	});

	test('truncated and opaque search hits are not exact', () => {
		const groups = aggregateRuntimeSearchMatches([
			{
				call_id: 1,
				function_id: 'app.ts:run@1:1',
				path: 'app.ts',
				line: 1,
				field: 'args[0].recipient',
				value: {
					kind: 'struct',
					entries: [{ key: 'id', value: { kind: 'primitive', value: 'rec_1' } }],
					truncated: true,
					reason: 'wide_object',
				},
			},
			{
				call_id: 2,
				function_id: 'app.ts:run@2:1',
				path: 'app.ts',
				line: 2,
				field: 'args[0].secret',
				value: { kind: 'opaque', jsType: 'object' },
			},
		]);
		expect(groups[0]?.completeness).toBe('partial');
		expect(groups[1]?.completeness).toBe('unavailable');
	});
});

describe('summarizeAgentRuntimeValue', () => {
	test('summarizes arrays as length, samples, and remaining_items', () => {
		const wallets = Array.from({ length: 20 }, (_, index) => ({
			id: `wallet-${index}`,
			balance_units: index === 0 ? '1000000000' : '1000000',
		}));

		const summarized = summarizeAgentRuntimeValue(wallets) as {
			kind: string;
			length: number;
			samples: unknown[];
			remaining_items: number;
		};

		expect(summarized.kind).toBe('array');
		expect(summarized.length).toBe(20);
		expect(summarized.samples).toHaveLength(2);
		expect(summarized.remaining_items).toBe(18);
		expect(summarized.samples[0]).toMatchObject({
			id: 'wallet-0',
			balance_units: '1000000000',
		});
	});

	test('depth and key limits stay marked truncated, never a plain Object string', () => {
		const deep = { a: { b: { c: { d: { e: { id: 1 } } } } } };
		expect(summarizeAgentRuntimeValue(deep)).toEqual({
			a: {
				b: {
					c: {
						d: { __rasputin_truncated: true, preview: 'Object' },
					},
				},
			},
		});
		const wide = Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`k${index}`, index]));
		const summarized = summarizeAgentRuntimeValue(wide) as Record<string, unknown>;
		expect(summarized.__rasputin_truncated).toBe(true);
		expect(summarized.__omitted_keys).toBeUndefined();
		expect(summarized.__original_length).toBe(20);
	});

	test('JavaScript undefined becomes an omitted marker so JSON keeps the slot', () => {
		expect(summarizeAgentRuntimeValue(undefined)).toEqual(rasputinOmitted());
		expect(summarizeAgentRuntimeValue({ kind: 'undefined' })).toEqual({ kind: 'undefined' });
	});

	test('array holes pass through and stay distinct from captured undefined', () => {
		expect(summarizeAgentRuntimeValue({ kind: 'hole' })).toEqual({ kind: 'hole' });
		expect(summarizeAgentRuntimeValue({ kind: 'undefined' })).toEqual({ kind: 'undefined' });
		expect(
			summarizeAgentRuntimeValue({
				kind: 'struct',
				array: true,
				entries: [
					{ key: '0', value: { kind: 'primitive', value: 1 } },
					{ key: '1', value: { kind: 'hole' } },
					{ key: '2', value: { kind: 'undefined' } },
				],
			}),
		).toEqual({
			kind: 'struct',
			array: true,
			entries: [
				{ key: '0', value: { kind: 'primitive', value: 1 } },
				{ key: '1', value: { kind: 'hole' } },
				{ key: '2', value: { kind: 'undefined' } },
			],
			truncated: false,
		});
	});

	test('truncated browser structs keep truncated:true through summarization', () => {
		const summarized = summarizeAgentRuntimeValue({
			kind: 'struct',
			entries: [
				{ key: 'id', value: { kind: 'primitive', value: 123 } },
				{ key: 'name', value: { kind: 'primitive', value: 'Avery' } },
			],
			truncated: true,
			reason: 'wide_object',
		});
		expect(summarized).toMatchObject({
			kind: 'struct',
			truncated: true,
			reason: 'wide_object',
		});
	});
});

describe('runtimeSearchQueriesFromErrors', () => {
	test('extracts balance_units from validation error text', () => {
		const message =
			'Expected property \'payload.0.balance_units\' to be string but found: 2; path="/payload/0/balance_units"';

		expect(runtimeSearchQueriesFromErrorText(message)).toContain('balance_units');
		expect(
			runtimeSearchQueriesFromErrors([
				'{"property":"/payload/0/balance_units","message":"Expected string"}',
			]),
		).toContain('balance_units');
	});
});

describe('resolveRuntimeInitialEvidenceMode', () => {
	test('prefers throw over search terms', () => {
		expect(
			resolveRuntimeInitialEvidenceMode({
				hasThrow: true,
				errorMessages: ['balance_units validation failed'],
			}),
		).toBe('throw');
	});

	test('uses search when error names a field and there is no throw', () => {
		expect(
			resolveRuntimeInitialEvidenceMode({
				hasThrow: false,
				errorMessages: ["Expected property 'payload.0.balance_units' to be string"],
			}),
		).toBe('search');
	});

	test('falls back when there is no throw and no named field', () => {
		expect(
			resolveRuntimeInitialEvidenceMode({
				hasThrow: false,
				errorMessages: ['Internal server error'],
			}),
		).toBe('fallback');
	});
});
