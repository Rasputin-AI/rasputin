import { ROUTES } from '~core/constants';
import { publicSiteUrl } from './public-site-url';

export const sveltekitInstallationConfigurationPrompt = `Add Rasputin to this SvelteKit application with the smallest safe change.

Rasputin reports server errors from @rasputin-ai/sveltekit. The Vite plugin instruments SSR. Server hooks start reporting. Read the installation guide before editing: ${publicSiteUrl(ROUTES.web.documentation.sdks.sveltekit.installation)}

Before changing files, inspect this repository and determine:

1. Whether this is a SvelteKit app (svelte.config, src/routes, src/hooks.server.ts). If it is not SvelteKit, stop.
2. Whether @rasputin-ai/sveltekit is already installed.
3. Whether the app already has src/hooks.server.ts.
4. How production builds and the Node adapter run. The server runtime requires adapter-node on a long-running Node process. If production uses adapter-vercel, adapter-netlify, Cloudflare, or another serverless or edge adapter, say so and do not pretend that setup is supported. The Vite plugin needs the git commit SHA and RASPUTIN_PROJECT_API_KEY during vite build. The server runtime needs that same SHA plus RASPUTIN_DSN and RASPUTIN_PROJECT_API_KEY at process start.

Configure this SvelteKit app only. Do not add @rasputin-ai/node, @rasputin-ai/elysia, @rasputin-ai/express, @rasputin-ai/fastify, @rasputin-ai/hono, or @rasputin-ai/koa.

Add the Vite plugin in vite.config before sveltekit():

import { rasputin } from '@rasputin-ai/sveltekit/vite';

Use Vite's defineConfig(({ command }) => ({ ... })) callback so the plugin can be disabled during vite dev:

rasputin({
  enabled: command === 'build',
  release: process.env.RASPUTIN_RELEASE!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY,
})

Follow these field rules exactly:

- The Vite plugin instruments SSR modules. It does not start reporting and does not transform the client bundle.
- Set enabled to command === 'build' so vite dev does not require a release SHA. Do not import the app's runtime environment module into vite.config. Builds still require a full release SHA.
- projectApiKey on the plugin is a CI/build secret used only to upload the production SSR instrumentation manifest. Set it from process.env.RASPUTIN_PROJECT_API_KEY. Never prefix it with PUBLIC_. A blank value skips the upload; the build still succeeds.
- release on the plugin must be the full git commit SHA of the source being built. Prefer a SHA the build host already exposes (VERCEL_GIT_COMMIT_SHA, COMMIT_REF, and similar). Otherwise set RASPUTIN_RELEASE during the build. Do not hardcode a SHA.
- Do not set buildId. The plugin generates it.

Always add server hooks in src/hooks.server.ts:

import { rasputinServerHooks } from '@rasputin-ai/sveltekit';
import { node } from '@rasputin-ai/sveltekit/runtime/node';
import { building } from '$app/environment';

const server = node({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
});

const rasputin = rasputinServerHooks({
  server,
  building,
});

export const init = rasputin.init;
export const handle = rasputin.handle;
export const handleError = rasputin.handleError;

- Always pass building from $app/environment. Omit it and capture stays off. During prerender and vite build, capture stays off.
- environment must be exactly one of: local, staging, production. Do not use NODE_ENV values such as development or test. The field cannot be omitted.
- dsn authenticates ingest-only events. Set it to process.env.RASPUTIN_DSN!. Do not invent or hardcode a DSN.
- projectApiKey authenticates privileged operations such as deploy announcement and source-inventory upload. Set it to process.env.RASPUTIN_PROJECT_API_KEY!. Never put it in a PUBLIC_ variable.
- release on node() must be the same git commit SHA you passed to the plugin. Set it to process.env.RASPUTIN_RELEASE! or a platform git SHA variable available to the Node process.
- If src/hooks.server.ts already exports init, handle, or handleError, pass those functions as options of the same name on rasputinServerHooks instead of replacing them.

If you cannot determine how production builds run, add the plugin and server hooks, then tell the developer to make RASPUTIN_RELEASE and RASPUTIN_PROJECT_API_KEY available during vite build and RASPUTIN_DSN, RASPUTIN_PROJECT_API_KEY, and RASPUTIN_RELEASE available to the Node process. Point them to ${publicSiteUrl(ROUTES.web.documentation.sdks.sveltekit.releaseSetup)}

After inspection, either ask only the questions needed to continue or make the smallest possible change. Briefly explain what changed. Do not output speculative code or make unrelated edits.`;
