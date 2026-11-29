import { logger } from '~core/logger';
import { Boxd, OpenCodeClient } from '~integrations/server';

const HIBERNATE_AFTER_ACK_MS = 1_500;

export const hibernateInvestigationMachine = (
	machineId: string,
	sessionId: string,
	serverUrl: string,
	contextId: string,
): void => {
	// The machine is blocked on this HTTP ack; hibernating first drops it.
	setTimeout(() => {
		void (async () => {
			try {
				const client = await OpenCodeClient.create(machineId, serverUrl);
				const statuses = await client.getStatuses();

				if (statuses[sessionId]?.type && statuses[sessionId]?.type !== 'idle') return;
				await Boxd.hibernateMachine(machineId);
				await Boxd.settleSandboxUsage(machineId, contextId);
			} catch (error) {
				logger.error('Failed to hibernate investigation machine', contextId, {
					machineId,
					error: error instanceof Error ? error.message : String(error),
				});
			}
		})();
	}, HIBERNATE_AFTER_ACK_MS);
};
