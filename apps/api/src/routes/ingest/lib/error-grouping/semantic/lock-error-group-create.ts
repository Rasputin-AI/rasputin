import { type Kysely, sql } from 'kysely';
import type { DB } from '~db';
import { GroupingBudgetError } from './grouping-budget-error';

export const lockErrorGroupCreate = async (trx: Kysely<DB>, projectId: string): Promise<void> => {
	await sql`SET LOCAL lock_timeout = '3s'`.execute(trx);
	try {
		await sql`SELECT pg_advisory_xact_lock(hashtext(${`error_group_create:${projectId}`}))`.execute(
			trx,
		);
	} catch (error) {
		const message = error instanceof Error ? error.message : '';
		if (message.includes('lock timeout') || message.includes('canceling statement')) {
			throw new GroupingBudgetError('Error group create lock timed out');
		}
		throw error;
	}
};
