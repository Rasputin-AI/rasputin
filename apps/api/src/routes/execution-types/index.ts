import { Elysia } from 'elysia';
import { getExecutionRecordingLiveHandler } from './get-execution-recording-live.handler';
import { getExecutionTypeHandler } from './get-execution-type.handler';
import { getExecutionTypeMetricsHandler } from './get-execution-type-metrics.handler';
import { getExecutionTypeRecordingsHandler } from './get-execution-type-recordings.handler';
import { getExecutionTypesHandler } from './get-execution-types.handler';

export const executionTypesRoute = new Elysia().group('/executionTypes', (group) =>
	group
		.use(getExecutionTypesHandler)
		.use(getExecutionRecordingLiveHandler)
		.use(getExecutionTypeMetricsHandler)
		.use(getExecutionTypeRecordingsHandler)
		.use(getExecutionTypeHandler),
);
