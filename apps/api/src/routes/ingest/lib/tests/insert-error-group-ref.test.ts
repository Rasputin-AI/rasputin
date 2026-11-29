import { describe, expect, test } from 'bun:test';
import type { Kysely } from 'kysely';
import type { DB } from '~db';
import { insertErrorGroupRef } from '../error-grouping/grouping-refs/insert-error-group-ref';

const REF = '3d1c0a7e-6b8f-4c2a-9e11-7a4b2c8d9e01';

const createExecutor = (opts: {
	insertReturning?: { error_group_id: string };
	existing?: { error_group_id: string };
}) => {
	const conflictColumns: string[] = [];
	const selectWheres: string[] = [];
	const deleteWheres: string[] = [];

	const whereChain = (wheres: string[], terminal: Record<string, unknown>) => {
		const chain: Record<string, unknown> = {
			...terminal,
			where: (col: string) => {
				wheres.push(col);
				return chain;
			},
		};
		return chain;
	};

	const executor = {
		deleteFrom: () =>
			whereChain(deleteWheres, {
				execute: async () => {},
			}),
		insertInto: () => ({
			values: () => ({
				onConflict: (
					build: (oc: {
						column: (col: string) => { doNothing: () => unknown };
						columns: (cols: string[]) => { doNothing: () => unknown };
					}) => unknown,
				) => {
					build({
						column: (col) => {
							conflictColumns.push(col);
							return { doNothing: () => ({}) };
						},
						columns: (cols) => {
							conflictColumns.push(...cols);
							return { doNothing: () => ({}) };
						},
					});
					return {
						returning: () => ({
							executeTakeFirst: async () => opts.insertReturning,
						}),
					};
				},
			}),
		}),
		selectFrom: () =>
			whereChain(selectWheres, {
				select: () =>
					whereChain(selectWheres, {
						executeTakeFirstOrThrow: async () => {
							if (!opts.existing) throw new Error('missing grouping_ref');
							return opts.existing;
						},
					}),
			}),
	};

	return {
		executor: executor as unknown as Kysely<DB>,
		conflictColumns,
		selectWheres,
		deleteWheres,
	};
};

describe('insertErrorGroupRef', () => {
	test('conflicts on project and grouping_ref together', async () => {
		const { executor, conflictColumns, deleteWheres } = createExecutor({
			insertReturning: { error_group_id: 'group-b' },
		});

		const id = await insertErrorGroupRef(executor, {
			groupingRef: REF,
			errorGroupId: 'group-b',
			projectId: 'proj-b',
		});

		expect(id).toBe('group-b');
		expect(conflictColumns.sort()).toEqual(['grouping_ref', 'project_id']);
		expect(deleteWheres).toContain('project_id');
	});

	test('loads the existing group only for the same project', async () => {
		const { executor, conflictColumns, selectWheres } = createExecutor({
			existing: { error_group_id: 'group-b' },
		});

		const id = await insertErrorGroupRef(executor, {
			groupingRef: REF,
			errorGroupId: 'group-b',
			projectId: 'proj-b',
		});

		expect(id).toBe('group-b');
		expect(conflictColumns.sort()).toEqual(['grouping_ref', 'project_id']);
		expect(selectWheres).toContain('project_id');
		expect(selectWheres).toContain('grouping_ref');
	});
});
