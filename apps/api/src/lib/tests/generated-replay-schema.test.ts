import { describe, expect, test } from 'bun:test';
import { Value } from '@sinclair/typebox/value';
import type { UnwrapSchema } from 'elysia/types';
import { runtimeExecutionStateSchema } from '~db/schemas';
import {
	ErrorGroupRuntimeReplaySchema,
	ExecutionRecordingReplay,
} from '../../../generated/schemas';

const state = runtimeExecutionStateSchema.parse({
	version: 4,
	captureProfile: {
		source: 'automatic',
		functionBoundaries: 'full',
		functionValues: 'full',
		timings: 'full',
	},
	executionId: 'replay',
	execution: { kind: 'custom', name: 'replay' },
	functions: [
		{
			functionId: 'rf_replay',
			name: 'replay',
			params: [
				{
					kind: 'object',
					properties: [
						{
							key: 'items',
							binding: {
								kind: 'array',
								elements: [
									{ kind: 'omitted' },
									{ kind: 'rest', binding: { kind: 'identifier', name: 'remaining' } },
								],
							},
						},
					],
				},
			],
		},
	],
	events: [],
});
const payload = { runtime_state: state, reason: null };

describe('generated replay response schemas', () => {
	for (const [name, schema] of [
		['error-group replay', ErrorGroupRuntimeReplaySchema],
		['execution recording', ExecutionRecordingReplay],
	] as const) {
		test(`${name} retains recursive bindings when Elysia unwraps the schema`, () => {
			const response: UnwrapSchema<typeof schema> = payload;
			expect(Value.Check(schema, response)).toBe(true);
		});

		test(`${name} rejects malformed nested bindings`, () => {
			const invalid = {
				...payload,
				runtime_state: {
					...state,
					functions: [
						{
							functionId: 'rf_bad',
							name: 'bad',
							params: [
								{
									kind: 'object',
									properties: [{ key: 'bad', binding: { kind: 'identifier' } }],
								},
							],
						},
					],
				},
			};
			expect(Value.Check(schema, invalid)).toBe(false);
		});
	}
});
