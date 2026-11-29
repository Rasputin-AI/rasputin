import { ROUTES } from '~core/constants';
import { publicSiteUrl } from './public-site-url';

export const sveltekitConfigureReleasesPrompt = `Rasputin SvelteKit needs the Git commit SHA (release) in two places: the Vite plugin during vite build, and the Node server runtime at process start. If release is missing, blank, or not a git SHA, the SDK is inert and does not send events.

Read this guide before editing: ${publicSiteUrl(ROUTES.web.documentation.sdks.sveltekit.releaseSetup)}

The Vite plugin reads release during the frontend build. RASPUTIN_DSN, RASPUTIN_PROJECT_API_KEY, and RASPUTIN_RELEASE must also exist on the running Node process for adapter-node.

Pass release to the Vite plugin as rasputin({ release, projectApiKey }) and pass the same SHA to node(). Rasputin does not read platform environment variables for you.

Keep the Vite plugin disabled during vite dev with enabled: command === 'build' in a defineConfig(({ command }) => ({ ... })) callback. This does not relax the release requirement for vite build.

If this app already builds or runs on a host that exposes one of these variables, use that variable as release instead of creating RASPUTIN_RELEASE:

- VERCEL_GIT_COMMIT_SHA
- RAILWAY_GIT_COMMIT_SHA
- RENDER_GIT_COMMIT
- COMMIT_REF
- CF_PAGES_COMMIT_SHA
- HEROKU_SLUG_COMMIT
- GIT_COMMIT, COMMIT_SHA, or GIT_SHA

Example: release: process.env.VERCEL_GIT_COMMIT_SHA!

If none of those variables are available during the build (for example, the app is compiled inside Docker by fly deploy), set RASPUTIN_RELEASE to the full Git commit SHA in the build environment and pass release: process.env.RASPUTIN_RELEASE! to the plugin.

projectApiKey is a secret. Pass it to the Vite plugin and to node() from RASPUTIN_PROJECT_API_KEY. Never prefix it with PUBLIC_.

The SHA you pass must describe the commit being compiled and deployed, update on every production build, and never be a hardcoded value.

Inspect this repository to determine how production SvelteKit builds and the Node adapter start. That may be a platform build, a Dockerfile, a local CLI such as fly deploy, or something else. Before changing anything, confirm from the repository that you understand both the build command and the process start command.

If configuration is required, make the smallest possible change needed to pass the deployment's Git SHA into release. Prefer an existing platform variable over adding RASPUTIN_RELEASE. Prefer existing build and deploy configuration. Do not add dependencies, scripts, abstractions, or new files unless strictly necessary. Do not make unrelated changes.

If the repository does not contain enough information to determine the build or deploy mechanism, make no changes. Briefly explain what is missing and what the developer needs to configure manually.

If Rasputin's release is already configured correctly, make no changes and say so. Keep your explanation brief and only show code that was actually changed.`;
