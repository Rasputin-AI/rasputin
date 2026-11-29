import type { Selectable } from 'kysely';
import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { db } from '~db';
import type { Investigations } from '~db/types';

const claimGenerationRef = sql.ref(`${TABLES.Investigation}.claim_generation`);

export const claimInvestigation = async (
	investigationId: string,
): Promise<Selectable<Investigations> | undefined> => {
	return db
		.updateTable(TABLES.Investigation)
		.set({
			status: 'running',
			started_at: new Date(),
			claim_generation: sql`${claimGenerationRef} + 1`,
		})
		.where('id', '=', investigationId)
		.where('status', 'in', ['pending', 'running'])
		.returningAll()
		.executeTakeFirst();
};
