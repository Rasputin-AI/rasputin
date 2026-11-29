import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { OrganizationUsage } from '~db/services';
import { enqueueSandboxCleanup } from '~queues';

export const deleteProjectWithWorkspaces = async (
	projectId: string,
	organizationId: string,
	contextId: string,
): Promise<void> => {
	const tasks = await db.transaction().execute(async (trx) => {
		const project = await trx
			.selectFrom(TABLES.Project)
			.select('id')
			.where('id', '=', projectId)
			.where('organization_id', '=', organizationId)
			.executeTakeFirst();

		if (!project) return [];

		await trx
			.insertInto(TABLES.OrganizationSandboxCleanup)
			.columns(['boxd_machine_id', 'organization_id'])
			.expression((eb) =>
				eb
					.selectFrom(TABLES.Conversation)
					.select((exp) => [
						exp.ref('boxd_machine_id').$notNull().as('boxd_machine_id'),
						'organization_id',
					])
					.where('project_id', '=', projectId)
					.where('boxd_machine_id', 'is not', null),
			)
			.onConflict((oc) => oc.column('boxd_machine_id').doNothing())
			.execute();

		await trx.deleteFrom(TABLES.Project).where('id', '=', projectId).execute();
		await OrganizationUsage.recountOrganizationMetricsStorage(trx, organizationId);

		return await trx
			.selectFrom(TABLES.OrganizationSandboxCleanup)
			.select(['boxd_machine_id', 'organization_id'])
			.where('organization_id', '=', organizationId)
			.execute();
	});

	for (const task of tasks) {
		try {
			await enqueueSandboxCleanup(task.boxd_machine_id, task.organization_id);
		} catch (error) {
			logger.error('Failed to enqueue sandbox cleanup', contextId, {
				projectId,
				machineId: task.boxd_machine_id,
				error,
			});
		}
	}
};
