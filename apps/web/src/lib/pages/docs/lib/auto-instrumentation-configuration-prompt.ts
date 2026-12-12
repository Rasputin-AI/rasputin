import {
	type DocsPlatform,
	getDocsPath,
	getDocsTrackSdkLabel,
	toDocsServerPlatform,
} from './docs-platform';
import { derivePackageName } from './installation-package-managers';
import { publicSiteUrl } from './public-site-url';
import { deriveClientName } from './runtime-recorder-content';

export const getAutoInstrumentationPrompt = (linkPlatform: DocsPlatform) => {
	const serverPlatform = toDocsServerPlatform(linkPlatform);
	const setupUrl = publicSiteUrl(getDocsPath(linkPlatform, 'runtimeRecorderSetup'));
	const installationUrl = publicSiteUrl(getDocsPath(linkPlatform, 'installation'));
	const packageName = derivePackageName(serverPlatform);
	const sdk = getDocsTrackSdkLabel(linkPlatform);

	const initHint =
		serverPlatform === 'elysia'
			? `For ${packageName}, look for RasputinInit that returns { client, plugin } and registers the plugin on the Elysia app.`
			: serverPlatform === 'express'
				? `For ${packageName}, look for RasputinInit that returns { client, requestMiddleware, errorMiddleware }. requestMiddleware must be registered first, before parsers and routes. errorMiddleware must be registered after routes and before the app's final error handler.`
				: serverPlatform === 'fastify'
					? `For ${packageName}, look for RasputinInit that returns { client, plugin }. plugin must be registered with await app.register(plugin) before routes and route plugins.`
					: serverPlatform === 'hono'
						? `For ${packageName}, look for RasputinInit that returns { client, middleware }. middleware must be registered once with app.use(middleware) before other middleware and routes.`
						: serverPlatform === 'koa'
							? `For ${packageName}, look for RasputinInit that returns { client, middleware }. middleware must be registered once with app.use(middleware) as the first middleware, before error handlers, body parsers and routes.`
							: `For ${packageName}, look for a RasputinInit call that creates the client (for example const rasputin = RasputinInit({ ... })).`;

	const preloadFlag = `bun --preload ${packageName}/instrument/bun <entry>`;
	const importFlag = `node --import ${packageName}/instrument/node <entry>`;
	const clientName = deriveClientName(serverPlatform);

	const httpScopeNote =
		serverPlatform === 'elysia'
			? `
HTTP requests are already scoped as executions by the Elysia plugin. Do not wrap HTTP handlers again. Only mention execution.createScope() for background jobs or other non-HTTP work when the repository clearly has that code.
`
			: serverPlatform === 'express'
				? `
HTTP requests are already scoped as executions by the Express request middleware. Do not wrap HTTP handlers again. Only mention execution.createScope() for background jobs or other non-HTTP work when the repository clearly has that code.
`
				: serverPlatform === 'fastify'
					? `
HTTP requests are already scoped as executions by the Fastify plugin. Do not wrap HTTP handlers again. Only mention execution.createScope() for background jobs or other non-HTTP work when the repository clearly has that code.
`
					: serverPlatform === 'hono'
						? `
HTTP requests are already scoped as executions by the Hono middleware. Do not wrap HTTP handlers again. Only mention execution.createScope() for background jobs or other non-HTTP work when the repository clearly has that code.
`
						: serverPlatform === 'koa'
							? `
HTTP requests are already scoped as executions by the Koa middleware. Do not wrap HTTP handlers again. Only mention execution.createScope() for background jobs or other non-HTTP work when the repository clearly has that code.
`
							: '';

	return `Set up Rasputin automatic instrumentation for this repository with the smallest safe change.

Automatic instrumentation lets Rasputin record function arguments, return values, and call history when an execution throws. Read this guide before editing: ${setupUrl}

Before changing files, inspect this repository and determine:

1. Which ${sdk} services exist and should use Rasputin.
2. Whether each relevant service already initializes Rasputin with RasputinInit.
3. How the service is built: bundled (Vite SSR, Rolldown, tsdown, Rollup, esbuild, or tsup), compiled with tsc into one file per source file, or run without a build step (for example bun src/app.ts).
4. Which runtime starts each service in staging or production (Node, Bun, or both).
5. Whether automatic instrumentation is supported for that service's runtime and build output.

Hard stop. Rasputin must already be installed:

- Every service you plan to instrument must already call RasputinInit at startup before you change anything else.
- ${initHint}
- If no service in the repository has RasputinInit in place, stop immediately. Make no file changes. Tell the developer to install Rasputin first: ${installationUrl}
- Do not add RasputinInit, install SDK packages, or configure API keys as part of this task.

If the repository contains more than one service, list every service you found and which ones already have RasputinInit. Ask which single service to instrument in this run if it is not clear. Do not configure multiple services in one run unless the user explicitly asks for all of them.

Pick the method from how the service runs in staging or production.

Bundled with Vite (SSR builds), Rolldown, tsdown, or Rollup:
- Add rasputin() from ${packageName}/bundler to the existing plugins list
- Rollup: list it first, and keep function and class names if the build minifies
- tsdown: add workspace packages to deps.alwaysBundle so they are recorded

Bundled with esbuild or tsup:
- Add rasputin() from ${packageName}/esbuild to plugins (esbuild) or esbuildPlugins (tsup)
- List it after any other plugin that loads source files
- tsup: set sourcemap: true, and add workspace packages to noExternal

For both, call rasputin({ release: process.env.RASPUTIN_RELEASE, projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY }) with the same release as RasputinInit, and make sure both variables are set where the service is built. Do not add --import or --preload to a bundled service. If the bundle is started with node --enable-source-maps, tell the developer that Rasputin reports wrong function and package names with that flag, and ask before removing it.

Compiled with tsc into one output file per source file:
- After the existing compile step, run rasputin-instrument on the compiled output, for example: tsc && rasputin-instrument dist
- Start the process as usual with no extra flags: node dist/app.js or bun dist/app.js
- Have TypeScript write .js.map files next to the output so recorded functions still point at the original .ts sources
- With pnpm and a framework SDK, add @rasputin-ai/node as a dependency, which provides rasputin-instrument

No build step:
- Bun, including TypeScript: ${preloadFlag}
- Node.js, JavaScript files only: ${importFlag}

Use the package that service already imports. Prefer updating existing build and start scripts. Do not introduce tsx, a custom Node loader stack, or a new build tool just to enable instrumentation.

Automatic instrumentation needs Node.js 22.15 or newer, or Bun 1.3 or newer. It is not supported for webpack, Next.js, bun build, tsx, custom Node loader stacks, Node's built-in TypeScript, or serverless and edge runtimes (AWS Lambda, Vercel and Netlify functions, Cloudflare Workers, Deno, and similar). Rasputin needs a long-running Node or Bun process. If a service falls into an unsupported category, make no instrumentation script changes for it. Explain why. For long-running Node or Bun services that cannot use auto-instrumentation, point the developer to execution.createScope() and execution.trace() instead. Do not use execution.run(). That API no longer exists. Do not add a serverless handler wrapper.

If configuration is required, make the smallest possible change: the plugin in an existing build config, rasputin-instrument after an existing compile step, or --preload or --import on a service with no build step. Do not add helper modules, new files, or unrelated changes unless strictly necessary.
${httpScopeNote}
When showing execution.createScope(), use this pattern on the existing Rasputin client (${clientName} for ${packageName}). scope.run() only enters the recording's async context and returns exactly what the callback returned. It does not wrap, replace, or observe Promises. The caller owns await, observeError, captureException, and finish(). Call scope.captureInput() with the job payload or other input you want retained on failure, including in light adaptive mode:

const scope = ${clientName}.execution.createScope({
  kind: 'job',
  name: 'sync-invoices',
})

scope.captureInput(job)

try {
  return await scope.run(() => syncInvoices(job))
} catch (error) {
  const observation = scope.observeError(error)
  ${clientName}.captureException(error, { observation })
} finally {
  scope.finish()
}

If automatic instrumentation is already configured correctly for the chosen service, make no changes and say so. Keep your explanation brief and only show code that was actually changed.`;
};
