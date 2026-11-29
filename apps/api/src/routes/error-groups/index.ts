import { Elysia } from 'elysia';
import { getErrorGroupHandler } from './get-error-group.handler';
import { getErrorGroupRuntimeReplayHandler } from './get-error-group-runtime-replay.handler';
import { getErrorGroupSourceFileHandler } from './get-error-group-source-file.handler';
import { getErrorGroupStackSnippetHandler } from './get-error-group-stack-snippet.handler';
import { getErrorGroupsHandler } from './get-error-groups.handler';
import { postErrorGroupLaunchInvestigationHandler } from './post-error-group-launch-investigation.handler';
import { postErrorGroupManualResolveHandler } from './post-error-group-manual-resolve.handler';
import { postErrorGroupMarkAsNoiseHandler } from './post-error-group-mark-as-noise.handler';
import { postErrorGroupPendingResolutionHandler } from './post-error-group-pending-resolution.handler';

export const errorGroupsRoute = new Elysia().group('/errorGroups', (group) =>
	group
		.use(getErrorGroupsHandler)
		.use(getErrorGroupRuntimeReplayHandler)
		.use(getErrorGroupSourceFileHandler)
		.use(getErrorGroupStackSnippetHandler)
		.use(postErrorGroupLaunchInvestigationHandler)
		.use(postErrorGroupManualResolveHandler)
		.use(postErrorGroupMarkAsNoiseHandler)
		.use(postErrorGroupPendingResolutionHandler)
		.use(getErrorGroupHandler),
);
