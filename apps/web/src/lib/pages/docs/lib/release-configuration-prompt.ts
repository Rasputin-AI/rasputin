export const codingAgentPrompt = `Rasputin reports production errors and, with server instrumentation, performance metrics and runtime recordings. It requires the Git commit SHA of the code currently running in production as the release field. If release is missing, blank, or not a git SHA, the SDK is inert and does not send events.

Pass release in RasputinInit. Rasputin does not read platform environment variables for you.

If this service already runs on a host that exposes one of these variables, use that variable as release instead of creating RASPUTIN_RELEASE:

- VERCEL_GIT_COMMIT_SHA
- RAILWAY_GIT_COMMIT_SHA
- RENDER_GIT_COMMIT
- COMMIT_REF
- CF_PAGES_COMMIT_SHA
- HEROKU_SLUG_COMMIT
- GIT_COMMIT, COMMIT_SHA, or GIT_SHA

Example: release: process.env.VERCEL_GIT_COMMIT_SHA!

If none of those variables are available at runtime, set RASPUTIN_RELEASE to the full Git commit SHA and pass release: process.env.RASPUTIN_RELEASE!

The value you pass must exist at runtime, describe the commit being deployed, update on every deployment, and never be a hardcoded SHA.

Inspect this repository to determine how production deployments happen. Before changing anything, confirm from the repository that you understand the deployment mechanism.

If configuration is required, make the smallest possible change needed to pass the deployment's Git SHA into release. Prefer an existing platform variable over adding RASPUTIN_RELEASE. Prefer existing deployment configuration. Do not add dependencies, scripts, abstractions, or new files unless strictly necessary. Do not make unrelated changes.

If the repository does not contain enough information to determine the deployment mechanism, make no changes. Briefly explain what is missing and what the developer needs to configure manually.

If Rasputin's release is already configured correctly, make no changes and say so. Keep your explanation brief and only show code that was actually changed.`;
