import { Elysia } from 'elysia';
import { deleteSlackConnectionHandler } from './delete-slack-connection.handler';
import { getSlackConnectUrlHandler } from './get-slack-connect-url.handler';
import { getSlackStatusHandler } from './get-slack-status.handler';
import { postSlackEventsHandler } from './post-slack-events.handler';
import { postSlackInteractionsHandler } from './post-slack-interactions.handler';
import { slackCallbackHandler } from './slack-callback.handler';

export const slackRoute = new Elysia().group('/slack', (group) =>
	group
		.use(postSlackInteractionsHandler)
		.use(postSlackEventsHandler)
		.use(getSlackStatusHandler)
		.use(getSlackConnectUrlHandler)
		.use(deleteSlackConnectionHandler)
		.use(slackCallbackHandler),
);
