import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';

const organizationMonthlyWindowStart = (at = new Date()): Date => {
	return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), 1));
};

export const countOrganizationMonthlyErrorGroups = async (
	executor: Kysely<DB>,
	organizationId: string,
	monthStart = organizationMonthlyWindowStart(),
): Promise<number> => {
	const { count } = await executor
		.selectFrom(TABLES.ErrorGroup)
		.select((eb) => eb.fn.countAll<number>().as('count'))
		.where('organization_id', '=', organizationId)
		.where('created_at', '>=', monthStart)
		.executeTakeFirstOrThrow();

	// pg returns COUNT (int8) as a string. "104" + 0 === "1040" and trips the limit.
	return Number(count);
};
