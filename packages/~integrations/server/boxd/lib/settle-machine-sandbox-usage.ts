import { NotFoundError } from '@boxd-sh/sdk';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { OrganizationUsage } from '~db/services';
import { getMachineUsage } from './get-machine-usage';
import { usdPerCurrencyUnit } from './usd-per-currency-unit';

export const settleMachineSandboxUsage = async (
	machineId: string,
	contextId: string,
): Promise<boolean> => {
	try {
		const [usage, conversation, cleanup, previous] = await Promise.all([
			getMachineUsage(machineId),
			db
				.selectFrom(TABLES.Conversation)
				.innerJoin(TABLES.Investigation, 'investigations.conversation_id', 'conversations.id')
				.select(['conversations.organization_id', 'investigations.id as investigation_id'])
				.where('conversations.boxd_machine_id', '=', machineId)
				.executeTakeFirst(),
			db
				.selectFrom(TABLES.OrganizationSandboxCleanup)
				.select('organization_id')
				.where('boxd_machine_id', '=', machineId)
				.executeTakeFirst(),
			db
				.selectFrom(TABLES.OrganizationSandboxUsage)
				.select(['organization_id', 'investigation_id'])
				.where('boxd_machine_id', '=', machineId)
				.orderBy('window_end', 'desc')
				.executeTakeFirst(),
		]);

		const organizationId =
			conversation?.organization_id ?? cleanup?.organization_id ?? previous?.organization_id;
		if (!organizationId) return true;

		const usdPerUnit = await usdPerCurrencyUnit(usage.currency);
		if (usdPerUnit == null) {
			logger.error('Skipped sandbox usage with unknown currency rate', contextId, {
				machineId,
				currency: usage.currency,
			});
			return false;
		}

		await OrganizationUsage.recordSandboxWindow({
			organizationId,
			investigationId: conversation?.investigation_id ?? previous?.investigation_id,
			machineId,
			windowStart: usage.period.start,
			windowEnd: usage.period.end,
			costMicro: usage.costMicro,
			currency: usage.currency,
			usdPerUnit,
		});

		// Incomplete figures can still grow. Boxd finalizes ~25 minutes after delete.
		return usage.complete;
	} catch (error) {
		if (error instanceof NotFoundError) return true;

		logger.error('Failed to settle sandbox usage', contextId, {
			machineId,
			error: error instanceof Error ? error.message : String(error),
		});

		return false;
	}
};
