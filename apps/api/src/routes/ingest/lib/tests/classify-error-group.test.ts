import { describe, expect, mock, test } from 'bun:test';
import { resolve } from 'node:path';

mock.module(
	resolve(
		import.meta.dir,
		'../../../../../../../packages/~integrations/server/typesafe-ai/typesafe-ai.ts',
	),
	() => ({
		TypeSafeAi: {
			evaluate: async () => ({
				answers: {},
				inputTokens: 0,
				outputTokens: 0,
			}),
		},
	}),
);

const { classifyErrorGroup, GroupingClassifyError } = await import(
	'../error-grouping/semantic/classify-error-group'
);

const candidates = [
	{ errorGroupId: 'g-a', description: 'TypeError on /users', distance: 0.1 },
	{ errorGroupId: 'g-b', description: 'TypeError on /orders', distance: 0.2 },
];

describe('classifyErrorGroup', () => {
	test('exclusive candidate match returns that group', async () => {
		const result = await classifyErrorGroup({
			description: 'TypeError on /users',
			candidates,
			contextId: 't',
			evaluate: async () => ({
				answers: { match: { type: 'choice', choice: 'g0' } },
				inputTokens: 1,
				outputTokens: 0,
			}),
		});
		expect(result.errorGroupId).toBe('g-a');
	});

	test('none and ambiguous probabilities create a new group', async () => {
		const none = await classifyErrorGroup({
			description: 'x',
			candidates,
			contextId: 't',
			evaluate: async () => ({
				answers: { match: { type: 'choice', choice: 'none' } },
				inputTokens: 1,
				outputTokens: 0,
			}),
		});
		expect(none.errorGroupId).toBeNull();

		const ambiguous = await classifyErrorGroup({
			description: 'x',
			candidates,
			contextId: 't',
			evaluate: async () => ({
				answers: {
					match: {
						type: 'choice',
						choice: 'g0',
						probabilities: { none: 0.4, g0: 0.41, g1: 0.19 },
					},
				},
				inputTokens: 1,
				outputTokens: 0,
			}),
		});
		expect(ambiguous.errorGroupId).toBeNull();
	});

	test('malformed answers throw for ingest retry', async () => {
		await expect(
			classifyErrorGroup({
				description: 'x',
				candidates,
				contextId: 't',
				evaluate: async () => ({
					answers: { match: { type: 'choice', choice: 'nope' } },
					inputTokens: 1,
					outputTokens: 0,
				}),
			}),
		).rejects.toBeInstanceOf(GroupingClassifyError);
	});
});
