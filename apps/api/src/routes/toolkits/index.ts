import { Elysia } from 'elysia';
import { deleteToolkitConnectionHandler } from './delete-toolkit-connection.handler';
import { getToolkitCatalogHandler } from './get-toolkit-catalog.handler';
import { getToolkitConnectUrlHandler } from './get-toolkit-connect-url.handler';
import { getToolkitToolsHandler } from './get-toolkit-tools.handler';
import { toolkitCallbackHandler } from './toolkit-callback.handler';

export const toolkitsRoute = new Elysia().group('/toolkits', (group) =>
	group
		.use(getToolkitCatalogHandler)
		.use(getToolkitConnectUrlHandler)
		.use(getToolkitToolsHandler)
		.use(deleteToolkitConnectionHandler)
		.use(toolkitCallbackHandler),
);
