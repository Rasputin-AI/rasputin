import { Elysia } from 'elysia';
import { getExecutionRecordingHandler } from './get-execution-recording.handler';
import { getExecutionRecordingSourceFileHandler } from './get-execution-recording-source-file.handler';

export const executionRecordingsRoute = new Elysia().group('/executionRecordings', (group) =>
	group.use(getExecutionRecordingSourceFileHandler).use(getExecutionRecordingHandler),
);
