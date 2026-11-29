import { TABLES } from '~core/constants';
import { db } from '~db';
import env from '~env';
import { Boxd } from '~integrations/server';

export const processSandboxCleanupJob = async (
	machineId: string,
	contextId: string,
): Promise<'complete' | 'incomplete'> => {
	if (!env.features.sandboxInvestigations) return 'complete';

	const task = await db
		.selectFrom(TABLES.OrganizationSandboxCleanup)
		.select('boxd_machine_id')
		.where('boxd_machine_id', '=', machineId)
		.executeTakeFirst();

	if (!task) return 'complete';

	await Boxd.deleteMachine(machineId);
	const settled = await Boxd.settleSandboxUsage(machineId, contextId);
	if (!settled) return 'incomplete';

	await db
		.deleteFrom(TABLES.OrganizationSandboxCleanup)
		.where('boxd_machine_id', '=', machineId)
		.execute();

	return 'complete';
};
