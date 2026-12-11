import { Elysia } from 'elysia';
import { corePlugin } from '@/plugins';
import env from '~env';
import { auth } from './auth';
import { rasputinPlugin } from './lib/rasputin-api';
import { startRuntimeDiagnostics } from './lib/runtime-diagnostics';
import {
	debugRoute,
	deployRoute,
	discordRoute,
	errorGroupsRoute,
	executionRecordingSessionsRoute,
	executionRecordingsRoute,
	executionTypesRoute,
	functionsRoute,
	githubRoute,
	ingestRoute,
	instrumentationManifestRoute,
	investigationsRoute,
	mcpConsentRoute,
	mcpRoute,
	miscellaneousRoute,
	oauthWellKnownRoute,
	organizationsRoute,
	projectsRoute,
	repoScansRoute,
	slackRoute,
	toolkitsRoute,
	usersRoute,
} from './routes';
import { rasputinBypass } from './routes/rasputin-bypass';

let stopRuntimeDiagnostics: (() => void) | undefined;

const app = new Elysia()
	.onStart(() => {
		if (env.ENVIRONMENT === 'prod') stopRuntimeDiagnostics = startRuntimeDiagnostics();
	})
	.onStop(() => stopRuntimeDiagnostics?.())
	.use(rasputinPlugin)
	// After Rasputin so this wrap is outer and skipped paths never become executions.
	.use(rasputinBypass)
	.use(corePlugin)
	.use(usersRoute)
	.use(projectsRoute)
	.use(investigationsRoute)
	.use(githubRoute)
	.use(discordRoute)
	.use(slackRoute)
	.use(toolkitsRoute)
	.use(errorGroupsRoute)
	.use(executionTypesRoute)
	.use(functionsRoute)
	.use(executionRecordingsRoute)
	.use(executionRecordingSessionsRoute)
	.use(organizationsRoute)
	.use(ingestRoute)
	.use(deployRoute)
	.use(debugRoute)
	.use(instrumentationManifestRoute)
	.use(miscellaneousRoute)
	.use(repoScansRoute)
	.use(mcpConsentRoute)
	.use(mcpRoute)
	.use(oauthWellKnownRoute)
	.all('/api/auth/*', ({ request }) => auth.handler(request))
	.listen(3000);

console.log(`☕ Rasputin is listening at ${app.server?.hostname}:${app.server?.port}`);
