import { Elysia } from 'elysia';
import { getRuntimeReplayDemoHandler } from './get-runtime-replay-demo.handler';

export const debugRoute = new Elysia().group('/debug', (group) =>
	group.use(getRuntimeReplayDemoHandler),
);
