import { describe, expect, test } from 'bun:test';
import type { Transaction } from 'kysely';
import type { DB } from '~db';
import { applyVerdict } from '../apply-verdict';
import type { TriageVerdict } from '../triage-verdict-types';

const contextId = 'context-id';
const now = new Date('2026-07-31T14:00:00.000Z');

const verdict = (overrides: Partial<TriageVerdict> = {}): TriageVerdict => ({
	group_id: 'grp-new',
	classification: 'valid',
	severity: 'normal',
	headline: 'Null deref in getUser',
	...overrides,
});

const mockTrx = () => {
	let updateSet: Record<string, unknown> | undefined;
	let inserted: Record<string, unknown> | undefined;
	const trx = {
		updateTable: () => ({
			set: (values: Record<string, unknown>) => {
				updateSet = values;
				return {
					where: () => ({
						returning: () => ({
							executeTakeFirstOrThrow: async () => ({ organization_id: 'org-1' }),
						}),
					}),
				};
			},
		}),
		insertInto: () => ({
			values: (values: Record<string, unknown>) => {
				inserted = values;
				return {
					execute: async () => [],
				};
			},
		}),
	} as unknown as Transaction<DB>;

	return {
		trx,
		getUpdateSet: () => updateSet,
		getInserted: () => inserted,
	};
};

describe('applyVerdict', () => {
	test('sets triage fields on the error group', async () => {
		const { trx, getUpdateSet } = mockTrx();

		await applyVerdict(trx, verdict(), now, contextId);

		expect(getUpdateSet()).toEqual({
			classification: 'valid',
			severity: 'normal',
			headline: 'Null deref in getUser',
			triaged_at: now,
			updated_at: now,
		});
	});

	test('stores a null headline when the model returns blank text', async () => {
		const { trx, getUpdateSet } = mockTrx();

		await applyVerdict(trx, verdict({ headline: '  \n  ' }), now, contextId);

		expect(getUpdateSet()?.headline).toBeNull();
	});

	test('records a triaged event', async () => {
		const { trx, getInserted } = mockTrx();

		await applyVerdict(trx, verdict(), now, contextId);

		expect(getInserted()).toMatchObject({
			organization_id: 'org-1',
			error_group_id: 'grp-new',
			investigation_id: null,
			type: 'triaged',
		});
	});
});
