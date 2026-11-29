import { TABLES } from '~core/constants';
import { db } from '~db';
import { OpenCodeClient } from '~integrations/server';

export type InvestigationWorkspace = {
	investigationId: string;
	conversationId: string;
	machineId: string | null;
	sessionId: string | null;
	baseSha: string;
	client: OpenCodeClient | null;
	initialRun: boolean;
	readOnly: boolean;
};

export const loadInvestigationWorkspace = async ({
	investigationId,
	organizationId,
}: {
	investigationId: string;
	organizationId: string;
}) => {
	const row = await db
		.selectFrom(TABLES.Investigation)
		.innerJoin(TABLES.ErrorGroup, 'error_groups.id', 'investigations.error_group_id')
		.innerJoin(TABLES.Deploy, 'deploys.id', 'investigations.deploy_id')
		.innerJoin(TABLES.Conversation, 'conversations.id', 'investigations.conversation_id')
		.select([
			'investigations.status',
			'conversations.id as conversation_id',
			'conversations.boxd_machine_id',
			'conversations.opencode_server_url',
			'conversations.opencode_session_id',
			'conversations.status as conversation_status',
			'error_groups.resolution_state',
			'deploys.release',
		])
		.where('investigations.id', '=', investigationId)
		.where('investigations.organization_id', '=', organizationId)
		.executeTakeFirst();

	if (!row) return { status: 'not_found' as const };

	const {
		boxd_machine_id: machineId,
		opencode_server_url: serverUrl,
		opencode_session_id: sessionId,
	} = row;

	let client: OpenCodeClient | null = null;
	if (machineId && serverUrl && sessionId) {
		client = await OpenCodeClient.create(machineId, serverUrl);
	}

	const initialRun = row.status === 'pending' || row.status === 'running';

	return {
		status: 'ready' as const,
		workspace: {
			investigationId,
			conversationId: row.conversation_id,
			machineId,
			sessionId,
			baseSha: row.release,
			client,
			initialRun,
			readOnly:
				row.resolution_state === 'resolved' ||
				row.conversation_status === 'closed' ||
				(!initialRun && !client),
		},
	};
};
