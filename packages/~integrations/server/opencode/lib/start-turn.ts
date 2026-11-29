import { INVESTIGATION_LLM } from '~core/constants';
import type { ActiveConversationTurn } from '~core/data-types';
import { Conversations } from '~db/services';
import env from '~env';
import { sleep } from '~utils/async';
import { Boxd } from '../../boxd/boxd';
import { getPromptId } from './get-prompt-id';
import type { ConversationWorkspace } from './types';

export const startTurn = async (
	workspace: Pick<ConversationWorkspace, 'conversationId' | 'machineId' | 'sessionId' | 'client'>,
	turn: Pick<ActiveConversationTurn, 'prompt' | 'reply'>,
) => {
	const { conversationId, machineId, sessionId, client } = workspace;
	const promptId = getPromptId(turn.prompt);

	let message = await client.getMessage(sessionId, promptId);
	if (!message) {
		const text = turn.prompt.content.parts
			.filter((part) => part.type === 'text')
			.map((part) => part.text)
			.join('\n');

		await client
			.prompt(
				sessionId,
				text,
				{
					providerID: INVESTIGATION_LLM[env.ENVIRONMENT].gateway,
					modelID: INVESTIGATION_LLM[env.ENVIRONMENT].modelId,
				},
				promptId,
			)
			.catch(() => {
				// A transport failure cannot tell us whether Boxd accepted the prompt.
			});

		const deadline = Date.now() + 15_000;
		while (!message && Date.now() < deadline) {
			await sleep(0.25);
			message = await client.getMessage(sessionId, promptId);
		}
	}

	if (!message) throw new Error('The workspace did not confirm accepting this turn');

	// OpenCode can remain healthy when a plugin fails to load, so the disk marker is the proof.
	const marker = await Boxd.execMachine(machineId, {
		command: ['test', '-f', `/home/boxd/.local/share/rasputin/turns/${promptId}.json`],
	}).catch(() => null);

	if (!marker?.success) {
		const saved = await Conversations.loadTurn(conversationId, turn.prompt.id);
		if (saved && !['pending', 'running'].includes(saved.reply.status)) return;
		throw new Error('The workspace completion plugin did not confirm tracking this turn');
	}

	await Conversations.acknowledgePrompt(conversationId, turn.prompt.id, promptId);
};
