import { HOUR_MS } from '~core/constants';
import { logger } from '~core/logger';
import {
	detectionQueue,
	executionRecordingQueue,
	investigationQueue,
	resolutionQueue,
	sandboxCleanupQueue,
} from '~queues';
import { PRUNE_INTERVAL_SECONDS } from './lib/detection/config/detection-config';
import { rasputin } from './lib/rasputin-worker';
import { runDailySweep } from './lib/sweeps/run-daily-sweep';
import { runEnqueueUnprocessedWork } from './lib/sweeps/run-enqueue-unprocessed-work';
import { runHourlyBillingSweep } from './lib/sweeps/run-hourly-billing-sweep';
import { detectionWorker } from './lib/workers/detection-worker';
import { executionRecordingWorker } from './lib/workers/execution-recording-worker';
import { investigationWorker } from './lib/workers/investigation-worker';
import { resolutionWorker } from './lib/workers/resolution-worker';
import { sandboxCleanupWorker } from './lib/workers/sandbox-cleanup-worker';

await runEnqueueUnprocessedWork();
await runHourlyBillingSweep();
await runDailySweep();

const hourlySweepTimer = setInterval(() => {
	void runHourlyBillingSweep();
}, HOUR_MS);

const dailySweepTimer = setInterval(() => {
	void runDailySweep();
}, PRUNE_INTERVAL_SECONDS * 1000);

const shutdown = async (): Promise<void> => {
	clearInterval(hourlySweepTimer);
	clearInterval(dailySweepTimer);

	await Promise.all([
		detectionWorker.close(),
		investigationWorker.close(),
		resolutionWorker.close(),
		executionRecordingWorker.close(),
		sandboxCleanupWorker.close(),
		detectionQueue.close(),
		investigationQueue.close(),
		resolutionQueue.close(),
		executionRecordingQueue.close(),
		sandboxCleanupQueue.close(),
	]);

	await rasputin.close();
};

process.once('SIGTERM', () => {
	void shutdown().finally(() => process.exit(0));
});
process.once('SIGINT', () => {
	void shutdown().finally(() => process.exit(0));
});

logger.info('Worker listening');
