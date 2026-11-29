import type { ActiveConversationTurn } from '~core/data-types';
import { Conversations } from '~db/services';
import { getPromptId } from './get-prompt-id';
import { getTurn } from './get-turn';
import { getUsage } from './get-usage';
import { projectTurn } from './project-turn';
import { readConversationArtifacts } from './read-conversation-artifacts';
import type { ConversationWorkspace, OpenCodeMessage } from './types';

export const persistTurn = async (
	workspace: ConversationWorkspace,
	messages: OpenCodeMessage[],
	options: {
		turn?: ActiveConversationTurn;
		status?: 'failed' | 'cancelled';
		failure?: string;
	} = {},
) => {
	const { turn, status, failure } = options;

	const active = turn ?? (await Conversations.loadTurn(workspace.conversationId));
	if (!active || (workspace.replyId && workspace.replyId !== active.reply.id)) return false;

	const currentTurn = getTurn(messages, getPromptId(active.prompt), active.previousPromptId);

	const reply = projectTurn(active.reply, currentTurn?.messages ?? []);
	if (failure) reply.error = { name: 'ConversationError', message: failure };

	const artifacts = await readConversationArtifacts(workspace.machineId, workspace.baseSha);

	let finalStatus: 'failed' | 'cancelled' | 'completed';
	if (status !== undefined) {
		finalStatus = status;
	} else if (reply.error?.name === 'MessageAbortedError') {
		finalStatus = 'cancelled';
	} else if (reply.error) {
		finalStatus = 'failed';
	} else {
		finalStatus = 'completed';
	}

	return Conversations.completeTurn({
		conversationId: workspace.conversationId,
		replyId: active.reply.id,
		promptSourceId: currentTurn?.prompt.info.id ?? null,
		reply,
		status: finalStatus,
		artifacts,
		usage: getUsage(currentTurn?.messages ?? []),
		contextId: workspace.contextId,
		claimGeneration: workspace.claimGeneration,
	});
};
