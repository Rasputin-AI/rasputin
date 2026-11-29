import { NotFoundError } from '@boxd-sh/sdk';
import { Conversations } from '~db/services';
import { Boxd } from '../../boxd/boxd';
import { OpenCodeClient } from '../opencode-client';
import { persistTurn } from './persist-turn';
import { readConversationArtifacts } from './read-conversation-artifacts';

type WorkspaceReference = {
	id: string;
	boxd_machine_id: string | null;
	opencode_server_url: string | null;
	opencode_session_id: string | null;
	release?: string;
};

const cancelTurnWithoutClient = async (
	workspace: WorkspaceReference,
	contextId: string,
	machineMissing: boolean,
) => {
	const active = await Conversations.loadTurn(workspace.id);
	if (!active) return;

	await Conversations.completeTurn({
		conversationId: workspace.id,
		replyId: active.reply.id,
		promptSourceId: null,
		reply: {
			...active.reply,
			error: machineMissing
				? {
						name: 'WorkspaceDeletedError',
						message: 'The workspace is no longer available.',
					}
				: null,
		},
		status: machineMissing ? 'failed' : 'cancelled',
		artifacts: null,
		contextId,
		usage: {
			inputTokens: 0,
			outputTokens: 0,
			cacheReadTokens: 0,
			cacheWriteTokens: 0,
			requestCount: 0,
		},
	});
};

export const deleteWorkspace = async (
	workspace: WorkspaceReference,
	contextId: string,
	preserveHistory = true,
): Promise<void> => {
	const machineId = workspace.boxd_machine_id;
	const serverUrl = workspace.opencode_server_url;
	const sessionId = workspace.opencode_session_id;
	const machine = machineId
		? await Boxd.getMachine(machineId).catch((error: unknown) => {
				if (error instanceof NotFoundError) return null;
				throw error;
			})
		: null;

	let saved = false;

	if (machine && machineId && serverUrl && sessionId) {
		const client = await OpenCodeClient.create(machineId, serverUrl);
		await client.abort(sessionId);

		if (preserveHistory) {
			saved = !!(await persistTurn(
				{
					conversationId: workspace.id,
					machineId,
					sessionId,
					client,
					baseSha: workspace.release ?? 'HEAD',
					contextId,
				},
				await client.getMessages(sessionId),
				{ status: 'cancelled' },
			));
		}
	} else if (preserveHistory) {
		await cancelTurnWithoutClient(workspace, contextId, !!workspace.boxd_machine_id && !machine);
	}

	if (machine && machineId && preserveHistory && !saved) {
		// Completion may have saved the turn already. Capture any later disk changes as
		// new revisions, keeping the patch referenced by an existing PR immutable.
		await Conversations.saveArtifacts(
			workspace.id,
			await readConversationArtifacts(machineId, workspace.release ?? 'HEAD'),
		);
	}

	if (machineId) {
		// Boxd never marks usage complete while the machine still exists.
		if (machine) await Boxd.deleteMachine(machineId);
		const settled = await Boxd.settleSandboxUsage(machineId, contextId);
		if (!settled) throw new Error('Sandbox usage settlement failed');
	}
};
