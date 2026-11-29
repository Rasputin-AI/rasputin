import { Elysia } from 'elysia';
import { postExecutionMetricsHandler } from './post-execution-metrics.handler';
import { postExecutionRecordingActivateHandler } from './post-execution-recording-activate.handler';
import { postExecutionRecordingRecordingsHandler } from './post-execution-recording-recordings.handler';
import { postExecutionRecordingSyncHandler } from './post-execution-recording-sync.handler';
import { postFunctionMetricsHandler } from './post-function-metrics.handler';
import { postIngestHandler } from './post-ingest.handler';

export const ingestRoute = new Elysia().group('/ingest', (app) =>
	app
		.use(postIngestHandler)
		.use(postFunctionMetricsHandler)
		.use(postExecutionMetricsHandler)
		.use(postExecutionRecordingActivateHandler)
		.use(postExecutionRecordingSyncHandler)
		.use(postExecutionRecordingRecordingsHandler),
);
