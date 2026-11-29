import { TABLES } from '~core/constants';
import { db } from '~db';
import { Conversations } from '~db/services';
import { OpenCodeClient } from '~integrations/server';
import { getCompletionOrigin } from './get-completion-origin';
import { getOrCreateInvestigationWorkspace } from './get-or-create-investigation-workspace';
import { OPENCODE_PROMPT } from './investigation-config';
import { loadInvestigationContext } from './load-investigation-context';

export const runLiveInvestigation = async (
	investigationId: string,
	contextId: string,
	claimGeneration: number,
): Promise<void> => {
	getCompletionOrigin();
	const loaded = await loadInvestigationContext(investigationId, contextId);
	if (!loaded.ok) throw new Error(loaded.reason);
	const { context } = loaded;

	const row = await db
		.selectFrom(TABLES.Investigation)
		.select('conversation_id')
		.where('id', '=', investigationId)
		.where('status', '=', 'running')
		.where('claim_generation', '=', claimGeneration)
		.executeTakeFirstOrThrow();

	if (!row.conversation_id) throw new Error('Investigation has no conversation.');

	const workspace = await getOrCreateInvestigationWorkspace(context, claimGeneration, contextId);

	let turn = await Conversations.loadTurn(row.conversation_id);
	if (!turn) {
		await Conversations.beginTurn({
			conversationId: row.conversation_id,
			text: OPENCODE_PROMPT,
			sender: { type: 'system' },
		});
		turn = await Conversations.loadTurn(row.conversation_id);
	}

	if (!turn) throw new Error('Investigation has no active turn.');

	await OpenCodeClient.startTurn(workspace, turn);
	// Job completion means launch was confirmed. Boxd now owns execution and completion delivery.
};
