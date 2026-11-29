import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { deleteWorkspace } from './delete-workspace';

export const cleanupResolvedWorkspaces = async (
	contextId: string,
	errorGroupId?: string,
	conversationId?: string,
): Promise<void> => {
	let query = db
		.selectFrom(TABLES.Conversation)
		.innerJoin(TABLES.Investigation, 'investigations.conversation_id', 'conversations.id')
		.innerJoin(TABLES.ErrorGroup, 'error_groups.id', 'investigations.error_group_id')
		.innerJoin(TABLES.Deploy, 'deploys.id', 'investigations.deploy_id')
		.select([
			'conversations.id',
			'boxd_machine_id',
			'opencode_server_url',
			'opencode_session_id',
			'deploys.release',
		])
		.where('error_groups.resolution_state', '=', 'resolved')
		.where('conversations.status', '=', 'open');

	if (errorGroupId) query = query.where('error_groups.id', '=', errorGroupId);
	if (conversationId) query = query.where('conversations.id', '=', conversationId);

	const workspaces = await query.execute().catch((error: unknown) => {
		logger.error('Failed to load resolved investigation workspaces', contextId, { error });
		return [];
	});

	for (const workspace of workspaces) {
		try {
			await deleteWorkspace(workspace, contextId);
			await db
				.updateTable(TABLES.Conversation)
				.set({
					boxd_machine_id: null,
					opencode_server_url: null,
					opencode_session_id: null,
					status: 'closed',
					closed_at: new Date(),
					updated_at: new Date(),
				})
				.where('id', '=', workspace.id)
				.where(
					'boxd_machine_id',
					workspace.boxd_machine_id === null ? 'is' : '=',
					workspace.boxd_machine_id,
				)
				.execute();
		} catch (error) {
			logger.error('Failed to clean up resolved investigation workspace', contextId, {
				conversationId: workspace.id,
				error,
			});
		}
	}
};
