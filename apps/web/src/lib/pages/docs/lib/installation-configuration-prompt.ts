import {
	type DocsPlatform,
	getDocsPath,
	getDocsTrackSdkLabel,
	toDocsServerPlatform,
} from './docs-platform';
import { derivePackageName } from './installation-package-managers';
import { publicSiteUrl } from './public-site-url';

export const getInstallationConfigurationPrompt = (platform: DocsPlatform) => {
	const installationUrl = publicSiteUrl(getDocsPath(platform, 'installation'));
	const recorderUrl = publicSiteUrl(getDocsPath(platform, 'runtimeRecorderSetup'));
	const releaseUrl = publicSiteUrl(getDocsPath(platform, 'configureReleases'));
	const sdk = getDocsTrackSdkLabel(platform);
	const packageName = derivePackageName(toDocsServerPlatform(platform));
	const frameworkWiring =
		platform === 'elysia'
			? 'This package returns { client, plugin }. Register the plugin as early as possible with .use(plugin) so each HTTP request is one recording.'
			: platform === 'express'
				? "This package returns { client, requestMiddleware, errorMiddleware }. Register requestMiddleware first, before parsers and routes. Register errorMiddleware after routes and before the app's final error handler. Leave body parsing to Express."
				: platform === 'fastify'
					? 'This package returns { client, plugin }. Register with await app.register(plugin) before routes and route plugins so root routes and nested plugins are recorded. Leave body parsing to Fastify.'
					: platform === 'hono'
						? 'This package returns { client, middleware }. Register app.use(middleware) once, before other middleware and routes. Do not read request or response bodies.'
						: platform === 'koa'
							? 'This package returns { client, middleware }. Register app.use(middleware) once, as the first middleware, before error handlers, body parsers and routes. Leave body parsing to Koa.'
							: '';

	return `Add Rasputin to this application with the smallest safe change.

Rasputin is an SDK for ${sdk} services. It reports production errors and associates them with the environment and deployed Git commit. Server instrumentation, a separate step, is what powers performance metrics and runtime recordings. Read the installation guide before editing: ${installationUrl}

Before changing files, inspect this repository and determine:

1. Which ${sdk} services exist in this repository.
2. Whether the chosen service is a long-running Node or Bun process. Rasputin is not supported on serverless or edge runtimes (AWS Lambda, Vercel and Netlify functions, Cloudflare Workers, Deno, and similar). If the service is serverless, make no file changes for it and say so.
3. Whether the chosen service should use ${packageName}.
4. Whether the repository has duplicate or ambiguous package layouts that require an explicit logical source mapping.

Configure exactly one service per run. If the repository contains more than one service, list every service you found and ask which single service to integrate before making any changes. Do not configure multiple services in one run. Do not guess which service is production. Wait for the user to choose.

Initialize Rasputin once at the chosen service startup. Keep the change minimal. Prefer an existing startup file and do not add dependencies, scripts, helper modules, new files, or unrelated changes.
${frameworkWiring ? `\n${frameworkWiring}\n` : ''}

Do not add rasputin-instrument, --import, or --preload. Error reporting works without instrumentation. Performance metrics and runtime recordings need functions wrapped so Rasputin can see calls, arguments, and returns. That is a separate step. If the developer asks for metrics or recordings, point them to ${recorderUrl} instead of doing it here.

Use these client fields and follow their meaning exactly:

- dsn authenticates ingest-only events to the developer's Rasputin project. Set it to process.env.RASPUTIN_DSN!. Do not invent or hardcode a DSN. Tell me where to set it at runtime. Do not use a project API key for application ingest.
- projectApiKey authenticates privileged operations such as deploy announcement and source-inventory upload. Set it to process.env.RASPUTIN_PROJECT_API_KEY!. Do not invent or hardcode it. Never put it in frontend code. A blank value leaves the SDK fully inert.
- environment must be exactly one of: local, staging, production. Do not use NODE_ENV values such as development or test. The field cannot be omitted.
- release identifies the Git commit deployed to production. Set it to process.env.RASPUTIN_RELEASE!, but do not configure this value or change deployment files. Add this comment next to it:
  // Go to ${releaseUrl} to understand how to set this
- enabled controls whether Rasputin sends events. Enable it only when the environment is staging or production. Keep it disabled locally.
- logSuccess is optional and defaults to false. Set it to true to print a configuration summary when setup succeeds. Mapping failures still warn.
- moduleUrl is optional. When used, set it to import.meta.url from the initialization file to improve local stack-path display.
- repoRoot is an optional local filesystem display hint. It must never be used to represent a Docker path as Git identity.
- sourceRoot is an optional repository-relative Git folder for a single-package service, such as apps/api. Add it only when automatic package matching is demonstrably ambiguous.
- sourceRoots is an optional package-name to repository-folder map for ambiguous monorepos. Do not add speculative mappings.

After inspection, either ask only the questions needed to continue or make the smallest possible change. Briefly explain what changed. Do not output speculative code or make unrelated edits.`;
};
