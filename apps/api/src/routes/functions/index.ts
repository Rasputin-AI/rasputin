import { Elysia } from 'elysia';
import { getFunctionDetailHandler } from './get-function-detail.handler';
import { getFunctionSnippetHandler } from './get-function-snippet.handler';
import { getFunctionsHandler } from './get-functions.handler';

export const functionsRoute = new Elysia().group('/functions', (group) =>
	group.use(getFunctionsHandler).use(getFunctionDetailHandler).use(getFunctionSnippetHandler),
);
