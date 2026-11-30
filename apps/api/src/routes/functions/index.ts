import { Elysia } from 'elysia';
import { getFunctionDetailHandler } from './get-function-detail.handler';
import { getFunctionSourceHandler } from './get-function-source.handler';
import { getFunctionsHandler } from './get-functions.handler';

export const functionsRoute = new Elysia().group('/functions', (group) =>
	group.use(getFunctionsHandler).use(getFunctionDetailHandler).use(getFunctionSourceHandler),
);
