import type { ActiveConversationTurn } from '~core/data-types';
import {
	type ConversationWorkspace,
	OpenCodeClient,
	type OpenCodeMessage,
} from '~integrations/server';
import { enqueueInvestigationResult } from '~queues';

export const saveWorkspaceTurn = async (
	workspace: ConversationWorkspace,
	turn: ActiveConversationTurn,
	messages: OpenCodeMessage[],
	options: {
		status?: 'failed' | 'cancelled';
		failure?: string;
	} = {},
) => {
	const result = await OpenCodeClient.persistTurn(
		{ ...workspace, replyId: turn.reply.id },
		messages,
		{
			turn,
			...options,
		},
	);

	if (!result) return false;

	await finishWorkspaceTurn(workspace.conversationId, turn, workspace.contextId);
	return true;
};

export const finishWorkspaceTurn = async (
	conversationId: string,
	turn: ActiveConversationTurn,
	contextId: string,
) => {
	if (turn.prompt.sender_type === 'system') {
		await enqueueInvestigationResult(conversationId);
	}

	await OpenCodeClient.cleanupResolvedWorkspaces(contextId, undefined, conversationId);
};
