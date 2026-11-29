import { logger } from '~core/logger';
import { autoResolveSilentErrorGroups } from '../resolution/auto-resolve-silent-error-groups';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { toLogError } from '../to-log-error';

export const runSilenceResolutionSweep = async (): Promise<void> => {
	const contextId = logger.createContext();
	logger.debug('Starting silence resolution sweep', contextId);

	try {
		await runJobWithRasputinScope(
			'silence-resolution-sweep',
			() => autoResolveSilentErrorGroups(contextId),
			'scheduled',
		);
	} catch (error) {
		logger.error('Silence resolution sweep failed', contextId, { error: toLogError(error) });
	}

	logger.debug('Silence resolution sweep completed', contextId);
};
