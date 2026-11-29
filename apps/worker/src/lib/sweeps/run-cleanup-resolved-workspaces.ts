import { logger } from '~core/logger';
import { OpenCodeClient } from '~integrations/server';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';

export const runCleanupResolvedWorkspaces = async (): Promise<void> => {
	await runJobWithRasputinScope(
		'cleanup-resolved-workspaces',
		() => OpenCodeClient.cleanupResolvedWorkspaces(logger.createContext()),
		'scheduled',
	);
};
