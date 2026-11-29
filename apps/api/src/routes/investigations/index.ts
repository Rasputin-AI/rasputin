import { Elysia } from 'elysia';
import { getInvestigationHandler } from './get-investigation.handler';
import { getInvestigationChangesHandler } from './get-investigation-changes.handler';
import { getInvestigationSessionHandler } from './get-investigation-session.handler';
import { getInvestigationSessionEventsHandler } from './get-investigation-session-events.handler';
import { postInvestigationFixPrHandler } from './post-investigation-fix-pr.handler';
import { postInvestigationSessionAbortHandler } from './post-investigation-session-abort.handler';
import { postInvestigationSessionMessageHandler } from './post-investigation-session-message.handler';
import { postWorkspaceCompletionHandler } from './post-workspace-completion.handler';

export const investigationsRoute = new Elysia().group('/investigations', (group) =>
	group
		.use(getInvestigationHandler)
		.use(getInvestigationChangesHandler)
		.use(getInvestigationSessionHandler)
		.use(getInvestigationSessionEventsHandler)
		.use(postInvestigationSessionMessageHandler)
		.use(postInvestigationSessionAbortHandler)
		.use(postInvestigationFixPrHandler)
		.use(postWorkspaceCompletionHandler),
);
