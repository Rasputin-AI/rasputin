import { ROUTES } from '~core/constants';
import { publicSiteUrl } from './public-site-url';

export const sveltekitRuntimeRecorderPrompt = `Set up Rasputin runtime recording for this SvelteKit app with the smallest safe change.

The Vite plugin instruments SSR modules. rasputinServerHooks scopes each HTTP request. Read this guide before editing: ${publicSiteUrl(ROUTES.web.documentation.sdks.sveltekit.runtimeRecorder.configuration)}

Before changing files, inspect this repository and determine:

1. Whether this is a SvelteKit app that already uses @rasputin-ai/sveltekit.
2. Whether production uses adapter-node on a long-running Node process. If it uses adapter-vercel, adapter-netlify, Cloudflare, or another serverless or edge adapter, stop. Make no file changes. Tell the developer Rasputin is not supported there and to use adapter-node.
3. Whether vite.config already calls rasputin from @rasputin-ai/sveltekit/vite.
4. Whether src/hooks.server.ts already calls rasputinServerHooks with node() from @rasputin-ai/sveltekit/runtime/node.

Hard stop. Rasputin must already be installed:

- If the Vite plugin or server hooks are missing, stop immediately. Make no file changes. Tell the developer to install Rasputin first: ${publicSiteUrl(ROUTES.web.documentation.sdks.sveltekit.installation)}
- Do not add RasputinInit from @rasputin-ai/node.

If the Vite plugin and server hooks are already in place, HTTP requests are already instrumented and scoped. Make no instrumentation script changes.

Only change executionRecorder on node() when the developer asked to exclude sources, redact keys, or lower limits. Prefer the existing node() call in src/hooks.server.ts.

Example:

const server = node({
  // ...required options
  executionRecorder: {
    excludeSources: ['src/lib/logger/**'],
    redactKeys: ['customerEmail'],
  },
});

Do not wrap SvelteKit handle, load, actions, or +server.ts handlers with createScope. HTTP requests are already scoped.

If automatic instrumentation is already configured correctly, make no changes and say so. Keep your explanation brief and only show code that was actually changed.`;
