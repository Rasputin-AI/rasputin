import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { Boxd, OpenCodeClient } from '~integrations/server';
import { ensureInvestigationComposioMcp } from './ensure-investigation-composio-mcp';
import { getOrCreateInvestigationMachine } from './get-or-create-investigation-machine';
import { investigationEgressHosts } from './investigation-egress-hosts';
import type { InvestigationContext } from './load-investigation-context';
import { startOpenCodeServer } from './start-opencode-server';
import { writeInvestigationEvidence } from './write-investigation-evidence';

export const getOrCreateInvestigationWorkspace = async (
	context: InvestigationContext,
	claimGeneration: number,
	contextId: string,
) => {
	const row = await db
		.selectFrom(TABLES.Conversation)
		.innerJoin(TABLES.Investigation, 'investigations.conversation_id', 'conversations.id')
		.select([
			'conversations.id',
			'boxd_machine_id',
			'opencode_server_url',
			'opencode_session_id',
			'composio_mcp_url',
		])
		.where('investigations.id', '=', context.investigationId)
		.where('investigations.status', '=', 'running')
		.where('claim_generation', '=', claimGeneration)
		.executeTakeFirstOrThrow();

	const attach = async (values: {
		boxd_machine_id?: string;
		opencode_server_url?: string;
		opencode_session_id?: string;
		opencode_version?: string;
		composio_session_id?: string;
		composio_mcp_url?: string;
	}) => {
		await db.transaction().execute(async (trx) => {
			await trx
				.selectFrom(TABLES.Investigation)
				.select('id')
				.where('id', '=', context.investigationId)
				.where('status', '=', 'running')
				.where('claim_generation', '=', claimGeneration)
				.forUpdate()
				.executeTakeFirstOrThrow();
			await trx
				.updateTable(TABLES.Conversation)
				.set(values)
				.where('id', '=', row.id)
				.where('status', '=', 'open')
				.returning('id')
				.executeTakeFirstOrThrow();
		});
	};

	if (row.boxd_machine_id && row.opencode_server_url && row.opencode_session_id) {
		return {
			conversationId: row.id,
			machineId: row.boxd_machine_id,
			sessionId: row.opencode_session_id,
			client: await OpenCodeClient.create(row.boxd_machine_id, row.opencode_server_url),
		};
	}

	const machine = await getOrCreateInvestigationMachine({
		name: `${process.env.ENVIRONMENT ?? 'dev'}-investigation-${context.investigationId}`,
		machineId: row.boxd_machine_id,
		projectId: context.projectId,
		release: context.release,
		repoFullName: context.repoFullName,
		githubInstallationId: context.githubInstallationId,
		onAllocated: async (machineId) => {
			try {
				await attach({ boxd_machine_id: machineId });
			} catch (error) {
				const owner = await db
					.selectFrom(TABLES.Conversation)
					.select('status')
					.where('id', '=', row.id)
					.executeTakeFirst();
				// A newer launch may be adopting this machine; only a closed/deleted owner permits deletion.
				if (!owner || owner.status === 'closed') await Boxd.deleteMachine(machineId);
				throw error;
			}
		},
	});

	const machineId = machine.id;
	await writeInvestigationEvidence(machineId, context);

	const composioMcpUrl = await ensureInvestigationComposioMcp({
		organizationId: context.organizationId,
		toolkits: context.toolkits,
		storedMcpUrl: row.composio_mcp_url,
		persist: attach,
	});

	await Boxd.setEgressAllow(machineId, investigationEgressHosts(composioMcpUrl));

	logger.info('Starting OpenCode workspace', contextId, {
		investigationId: context.investigationId,
	});

	const server = await startOpenCodeServer(machineId, row.id, composioMcpUrl);
	const serverUrl = server.url;

	await Boxd.setEgressAllow(machineId, [
		...investigationEgressHosts(composioMcpUrl),
		new URL(serverUrl).hostname,
	]);

	const client = await OpenCodeClient.create(machineId, serverUrl);
	const health = await client.health();
	const session = await client.createSession(`Investigation ${context.investigationId}`);

	if (composioMcpUrl) {
		if (!server.composioSessionKey) {
			throw new Error('COMPOSIO_SESSION_KEY placeholder is missing');
		}

		const mcp = await client.addRemoteMcp('composio', {
			type: 'remote',
			url: composioMcpUrl,
			enabled: true,
			oauth: false,
			timeout: 20_000,
			// OpenCode 1.19 sends `{env:VAR}` literally in remote MCP headers.
			headers: { 'x-api-key': server.composioSessionKey },
		});
		if (mcp.composio?.status !== 'connected') {
			throw new Error(
				`OpenCode Composio MCP failed: ${mcp.composio?.error ?? mcp.composio?.status ?? 'missing'}`,
			);
		}
	}

	await attach({
		opencode_server_url: serverUrl,
		opencode_session_id: session.id,
		opencode_version: health.version,
	});

	return { conversationId: row.id, machineId, sessionId: session.id, client };
};
