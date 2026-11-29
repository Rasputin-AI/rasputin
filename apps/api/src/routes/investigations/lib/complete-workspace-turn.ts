import { TABLES } from '~core/constants';
import { db } from '~db';
import { Conversations } from '~db/services';
import { OpenCodeClient } from '~integrations/server';
import { hibernateInvestigationMachine } from './hibernate-investigation-machine';
import { finishWorkspaceTurn, saveWorkspaceTurn } from './save-workspace-turn';

type WorkspaceCompletion = {
	machineId: string;
	sessionId: string;
	promptId: string;
	status?: 'failed' | 'cancelled';
	failure?: string;
};

type WorkspaceCompletionAck = 'unauthorized' | 'retry' | { accepted: true };

export const completeWorkspaceTurn = async (
	conversationId: string,
	authorization: string | undefined,
	completion: WorkspaceCompletion,
	contextId: string,
): Promise<WorkspaceCompletionAck> => {
	if (
		!(await OpenCodeClient.verifyCompletionToken(
			authorization,
			conversationId,
			completion.machineId,
		))
	) {
		return 'unauthorized';
	}

	const workspace = await db
		.selectFrom(TABLES.Conversation)
		.leftJoin(TABLES.Investigation, 'investigations.conversation_id', 'conversations.id')
		.leftJoin(TABLES.Deploy, 'deploys.id', 'investigations.deploy_id')
		.select([
			'conversations.status',
			'boxd_machine_id',
			'opencode_server_url',
			'opencode_session_id',
			'deploys.release',
		])
		.where('id', '=', conversationId)
		.executeTakeFirst();

	if (
		!workspace ||
		workspace.status === 'closed' ||
		workspace.boxd_machine_id !== completion.machineId
	) {
		return { accepted: true };
	}

	if (!workspace.opencode_server_url || workspace.opencode_session_id !== completion.sessionId) {
		return 'retry';
	}

	const promptId = OpenCodeClient.getConversationPromptId(completion.promptId);
	if (!promptId) return 'retry';

	const turn = await Conversations.loadTurn(conversationId, promptId);
	if (!turn || OpenCodeClient.getPromptId(turn.prompt) !== completion.promptId) return 'retry';

	if (!['pending', 'running'].includes(turn.reply.status)) {
		await finishWorkspaceTurn(conversationId, turn, contextId);

		hibernateInvestigationMachine(
			completion.machineId,
			completion.sessionId,
			workspace.opencode_server_url,
			contextId,
		);

		return { accepted: true };
	}

	const client = await OpenCodeClient.create(completion.machineId, workspace.opencode_server_url);

	const [messages, statuses] = await Promise.all([
		client.getMessages(completion.sessionId),
		client.getStatuses(),
	]);

	const native = OpenCodeClient.getTurn(messages, completion.promptId, turn.previousPromptId);

	const busy = statuses[completion.sessionId] && statuses[completion.sessionId]?.type !== 'idle';
	if (busy || native?.superseded) return 'retry';

	const finished =
		native?.messages.length &&
		native.messages.every(
			(message) => message.info.time.completed !== undefined || !!message.info.error,
		);

	if (!finished && !completion.status) return 'retry';

	await saveWorkspaceTurn(
		{
			conversationId,
			machineId: completion.machineId,
			sessionId: completion.sessionId,
			baseSha: workspace.release ?? 'HEAD',
			client,
			contextId,
		},
		turn,
		messages,
		{
			status: completion.status,
			failure: completion.failure,
		},
	);

	hibernateInvestigationMachine(
		completion.machineId,
		completion.sessionId,
		workspace.opencode_server_url,
		contextId,
	);

	return { accepted: true };
};
