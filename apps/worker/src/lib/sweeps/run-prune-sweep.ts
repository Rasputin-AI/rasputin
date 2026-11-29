import { logger } from '~core/logger';
import { pruneExcessOccurrences } from '../retention/prune-excess-occurrences';
import { pruneExecutionMetricsRetention } from '../retention/prune-execution-metrics';
import { pruneExecutionRecordingRetention } from '../retention/prune-execution-recording';
import { pruneExpiredCodeSnippets } from '../retention/prune-expired-code-snippets';
import { pruneExpiredInstrumentationManifestUploads } from '../retention/prune-expired-instrumentation-manifest-uploads';
import { pruneExpiredSourceFiles } from '../retention/prune-expired-source-files';
import { pruneFunctionMetricsRetention } from '../retention/prune-function-metrics';
import { pruneSupersededInstrumentationManifests } from '../retention/prune-superseded-instrumentation-manifests';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { toLogError } from '../to-log-error';

export const runPruneSweep = async (): Promise<void> => {
	const contextId = logger.createContext();
	logger.debug('Starting prune sweep', contextId);

	try {
		await runJobWithRasputinScope(
			'prune-sweep',
			async () => {
				await pruneExcessOccurrences(contextId);
				await pruneExpiredCodeSnippets(contextId);
				await pruneExpiredSourceFiles(contextId);
				await pruneExpiredInstrumentationManifestUploads(contextId);
				await pruneSupersededInstrumentationManifests(contextId);
				await pruneFunctionMetricsRetention(contextId);
				await pruneExecutionMetricsRetention(contextId);
				await pruneExecutionRecordingRetention(contextId);
			},
			'scheduled',
		);
	} catch (error) {
		logger.error('Prune sweep failed', contextId, { error: toLogError(error) });
	}

	logger.debug('Prune sweep completed', contextId);
};
