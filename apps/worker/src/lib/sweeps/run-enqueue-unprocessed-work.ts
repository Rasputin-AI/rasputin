import { logger } from '~core/logger';
import { enqueueUnprocessedWork } from '../enqueue-unprocessed-work';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';

export const runEnqueueUnprocessedWork = async (): Promise<void> => {
	const contextId = logger.createContext();
	await runJobWithRasputinScope(
		'enqueue-unprocessed-work',
		() => enqueueUnprocessedWork(contextId),
		'custom',
	);
};
