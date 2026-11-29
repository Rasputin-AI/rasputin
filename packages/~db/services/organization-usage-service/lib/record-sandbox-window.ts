import { type Kysely, sql } from 'kysely';
import { TABLES } from '~core/constants';
import { roundUsd } from '~core/lib';
import { type DB, db } from '../../..';
import { isUniqueViolation } from '../../../helpers';
import { debitOrganizationCredits } from './debit-organization-credits';

export const recordSandboxWindow = async (
	input: {
		organizationId: string;
		investigationId?: string | null;
		machineId: string;
		windowStart: Date;
		windowEnd: Date;
		costMicro: number;
		currency: string;
		usdPerUnit: number;
	},
	executor: Kysely<DB> = db,
): Promise<void> => {
	try {
		await executor.transaction().execute(async (trx) => {
			await sql`SELECT pg_advisory_xact_lock(hashtext('sandbox-usage'), hashtext(${input.machineId}))`.execute(
				trx,
			);

			const settled = await trx
				.selectFrom(TABLES.OrganizationSandboxUsage)
				.select((eb) => eb.fn.sum('cost_micro').as('cost_micro'))
				.where('boxd_machine_id', '=', input.machineId)
				.executeTakeFirst();

			const deltaMicro = input.costMicro - Number(settled?.cost_micro ?? 0);
			if (deltaMicro <= 0) return;

			const deltaUsd = roundUsd((deltaMicro / 1_000_000) * input.usdPerUnit);
			if (deltaUsd <= 0) return;

			await debitOrganizationCredits(trx, {
				organizationId: input.organizationId,
				amountUsd: deltaUsd,
				source: 'sandbox',
				idempotencyKey: `debit:sandbox:${input.machineId}:${input.windowEnd.toISOString()}`,
				investigationId: input.investigationId,
			});

			await trx
				.insertInto(TABLES.OrganizationSandboxUsage)
				.values({
					organization_id: input.organizationId,
					investigation_id: input.investigationId ?? null,
					boxd_machine_id: input.machineId,
					window_start: input.windowStart,
					window_end: input.windowEnd,
					cost_micro: BigInt(deltaMicro),
					currency: input.currency.toUpperCase(),
					cost_usd: deltaUsd,
				})
				.execute();
		});
	} catch (error) {
		if (isUniqueViolation(error)) return;
		throw error;
	}
};
