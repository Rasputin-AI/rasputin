import { describe, expect, test } from 'bun:test';
import type { Transaction } from 'kysely';
import type { DB } from '~db';
import { createBatchErrorGroupIdBuffer } from '../error-grouping/bump-counts/batch-error-group-id-buffer';

const bumpInput = (
	overrides: Partial<{
		projectId: string;
		errorGroupId: string;
		deployId: string;
		occurredAt: Date;
	}> = {},
) => ({
	organizationId: 'org',
	projectId: overrides.projectId ?? 'proj-b',
	errorGroupId: overrides.errorGroupId ?? 'g1',
	release: 'sha-a',
	environment: 'production' as const,
	deployId: overrides.deployId ?? 'fix-deploy',
	occurredAt: overrides.occurredAt ?? new Date('2026-01-01T10:00:00.000Z'),
});

const sqlBlob = (value: unknown): string => {
	const seen = new Set<unknown>();
	const walk = (node: unknown): unknown => {
		if (node === null || typeof node !== 'object') return node;
		if (seen.has(node)) return undefined;
		seen.add(node);
		if ('toOperationNode' in node && typeof node.toOperationNode === 'function') {
			return walk(node.toOperationNode());
		}
		if (Array.isArray(node)) return node.map(walk);
		return Object.fromEntries(Object.entries(node).map(([key, val]) => [key, walk(val)]));
	};
	return JSON.stringify(walk(value));
};

describe('createBatchErrorGroupIdBuffer', () => {
	test('does not bump a group that belongs to another project', async () => {
		const fakeTrx = {
			selectFrom: () => ({
				select: () => ({
					where: () => ({
						where: () => ({
							executeTakeFirst: async () => undefined,
						}),
					}),
				}),
			}),
		} as unknown as Transaction<DB>;

		const buffer = createBatchErrorGroupIdBuffer();
		const result = await buffer.bump(fakeTrx, bumpInput({ errorGroupId: 'group-from-a' }));
		expect(result).toBeNull();
	});

	test('flush reopens using every deploy in the batch, not only the latest event', async () => {
		let bumpSelects = 0;
		const updateSets: Record<string, unknown>[] = [];
		const whereChain = {
			where: () => whereChain,
			forUpdate: () => ({
				executeTakeFirst: async () => ({
					id: 'g1',
					organization_id: 'org',
					resolution_state: 'resolved',
					resolved_by_investigation_id: 'inv-1',
					resolved_via: 'investigation',
					resolved_in_deploy_id: 'fix-deploy',
					occurrence_count: 10,
				}),
			}),
			executeTakeFirst: async () => {
				bumpSelects += 1;
				if (bumpSelects === 1) {
					return {
						id: 'g1',
						occurrence_count: 10,
						organization_id: 'org',
						resolution_state: 'resolved',
						regress: true,
					};
				}
				return { regress: false };
			},
		};
		const updateWhere = {
			where: () => updateWhere,
			returning: () => ({
				executeTakeFirst: async () => ({ resolution_state: 'open' }),
			}),
		};
		const fakeTrx = {
			selectFrom: () => ({
				select: () => whereChain,
			}),
			updateTable: () => ({
				set: (values: Record<string, unknown>) => {
					updateSets.push(values);
					return updateWhere;
				},
			}),
			insertInto: () => ({
				values: () => ({
					execute: async () => {},
					executeTakeFirst: async () => {},
				}),
			}),
		} as unknown as Transaction<DB>;

		const buffer = createBatchErrorGroupIdBuffer();
		const first = await buffer.bump(
			fakeTrx,
			bumpInput({
				deployId: 'fix-deploy',
				occurredAt: new Date('2026-01-01T10:00:00.000Z'),
			}),
		);
		const second = await buffer.bump(
			fakeTrx,
			bumpInput({
				deployId: 'old-deploy',
				occurredAt: new Date('2026-01-01T10:01:00.000Z'),
			}),
		);

		expect(first?.reopened).toBe(true);
		expect(second?.reopened).toBe(false);

		await buffer.flush(fakeTrx);

		expect(updateSets).toHaveLength(1);
		const blob = sqlBlob(updateSets[0]);
		expect(blob).toContain('fix-deploy');
		expect(blob).toContain('old-deploy');
		expect(blob).toContain('2026-01-01');
	});
});
