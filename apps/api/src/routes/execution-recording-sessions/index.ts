import { Elysia } from 'elysia';
import { postExecutionRecordingSessionHandler } from './post-execution-recording-session.handler';
import { postExecutionRecordingSessionCancelHandler } from './post-execution-recording-session-cancel.handler';

export const executionRecordingSessionsRoute = new Elysia().group(
	'/executionRecordingSessions',
	(group) =>
		group.use(postExecutionRecordingSessionCancelHandler).use(postExecutionRecordingSessionHandler),
);
