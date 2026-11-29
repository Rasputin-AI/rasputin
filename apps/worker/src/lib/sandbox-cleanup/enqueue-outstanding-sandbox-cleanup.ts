import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import env from '~env';
import { enqueueSandboxCleanup } from '~queues';

export const enqueueOutstandingSandboxCleanup = async (contextId: string): Promise<void> => {
	if (!env.features.sandboxInvestigations) return;

	const tasks = await db
		.selectFrom(TABLES.OrganizationSandboxCleanup)
		.select(['boxd_machine_id', 'organization_id'])
		.execute();

	logger.info('Enqueueing sandbox cleanup tasks', contextId, { count: tasks.length });

	for (const task of tasks) {
		await enqueueSandboxCleanup(task.boxd_machine_id, task.organization_id);
	}
};
