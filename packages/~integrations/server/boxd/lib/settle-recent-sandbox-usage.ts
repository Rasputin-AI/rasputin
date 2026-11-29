import { MS_PER_DAY, TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import env from '~env';
import { settleMachineSandboxUsage } from './settle-machine-sandbox-usage';

const RESETTLE_WINDOW_MS = 2 * MS_PER_DAY;

export const settleRecentSandboxUsage = async (
	contextId: string,
	now = new Date(),
): Promise<void> => {
	if (!env.features.sandboxInvestigations) return;

	const cutoff = new Date(now.getTime() - RESETTLE_WINDOW_MS);

	const [usageMachines, liveMachines] = await Promise.all([
		db
			.selectFrom(TABLES.OrganizationSandboxUsage)
			.select('boxd_machine_id')
			.where('window_end', '>=', cutoff)
			.distinct()
			.execute(),
		db
			.selectFrom(TABLES.Conversation)
			.select('boxd_machine_id')
			.where('boxd_machine_id', 'is not', null)
			.distinct()
			.execute(),
	]);

	const machineIds = new Set(
		[...usageMachines, ...liveMachines].flatMap((row) =>
			row.boxd_machine_id ? [row.boxd_machine_id] : [],
		),
	);

	for (const machineId of machineIds) {
		await settleMachineSandboxUsage(machineId, contextId);
	}

	logger.info('Resettled recent sandbox usage', contextId, { machineCount: machineIds.size });
};
