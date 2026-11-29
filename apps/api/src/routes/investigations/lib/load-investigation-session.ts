import type { InvestigationSessionSchema } from '~core/data-types';
import { Conversations } from '~db/services';
import { OpenCodeClient } from '~integrations/server';
import type { InvestigationWorkspace } from './load-investigation-workspace';
import { saveWorkspaceTurn } from './save-workspace-turn';

export const loadInvestigationSession = async (
	workspace: InvestigationWorkspace,
	before?: string,
): Promise<InvestigationSessionSchema> => {
	let history = await Conversations.loadHistory(workspace.conversationId, before);
	let active = before ? null : await Conversations.loadTurn(workspace.conversationId);

	if (
		!before &&
		!active &&
		history.messages.some((message) => ['pending', 'running'].includes(message.status))
	) {
		history = await Conversations.loadHistory(workspace.conversationId);
	}

	const initialPrompt = history.messages.find(
		(message) => message.sender_type === 'system' && message.role === 'user',
	);

	const initialReply = history.messages.find(
		(message) => message.reply_to_message_id === initialPrompt?.id,
	);

	let initialRun =
		workspace.initialRun && (!initialReply || ['pending', 'running'].includes(initialReply.status));

	if (
		active &&
		workspace.client &&
		workspace.sessionId &&
		workspace.machineId &&
		!workspace.readOnly
	) {
		const turnWorkspace = {
			conversationId: workspace.conversationId,
			machineId: workspace.machineId,
			sessionId: workspace.sessionId,
			client: workspace.client,
			baseSha: workspace.baseSha,
			contextId: workspace.conversationId,
		};

		if (
			!initialRun &&
			!active.prompt.source_message_ids.length &&
			Date.now() - active.reply.created_at.getTime() > 60_000
		) {
			await OpenCodeClient.startTurn(turnWorkspace, active).catch(() => {});
		}

		const snapshot = await Promise.all([
			workspace.client.getMessages(workspace.sessionId),
			workspace.client.getStatuses(),
		]).catch(() => null);

		if (snapshot) {
			const [messages, statuses] = snapshot;

			const native = OpenCodeClient.getTurn(
				messages,
				OpenCodeClient.getPromptId(active.prompt),
				active.previousPromptId,
			);

			const finished =
				native?.messages.length &&
				native.messages.every(
					(message) => message.info.time.completed !== undefined || !!message.info.error,
				);

			const idle = !statuses[workspace.sessionId] || statuses[workspace.sessionId]?.type === 'idle';
			if (finished && idle && !native?.superseded) {
				await saveWorkspaceTurn(turnWorkspace, active, messages);
				if (active.prompt.sender_type === 'system') initialRun = false;

				active = await Conversations.loadTurn(workspace.conversationId);
				history = await Conversations.loadHistory(workspace.conversationId);
			} else {
				const reply = OpenCodeClient.projectTurn(active.reply, native?.messages ?? []);
				history.messages = history.messages.map((message) =>
					message.id === reply.id ? reply : message,
				);
			}
		}
	}

	return {
		conversationId: workspace.conversationId,
		...history,
		workspaceReady: !!workspace.client,
		status: active || initialRun ? { type: 'busy' } : { type: 'idle' },
		readOnly: workspace.readOnly,
		canSendMessage: !workspace.readOnly && !initialRun && !active && !!workspace.client,
	};
};
