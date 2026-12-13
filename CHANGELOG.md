# Changelog

## [1.5.0](https://github.com/Rasputin-AI/rasputin/compare/rasputin-v1.4.0...rasputin-v1.5.0) (2026-12-13)


### Features

* add execution type metrics and sorting ([d2107f6](https://github.com/Rasputin-AI/rasputin/commit/d2107f61d5d1185c62ac28c585a97c7ebc6f5a78))
* add Koa framework scan support ([621a119](https://github.com/Rasputin-AI/rasputin/commit/621a1198ea7807edef4241a98e80067e2d8c3112))
* add Koa SDK documentation support ([376549e](https://github.com/Rasputin-AI/rasputin/commit/376549eb31852e2894d96e3863af5800bd756999))
* add organization access plugin ([a17b355](https://github.com/Rasputin-AI/rasputin/commit/a17b355873dfd57474c68cff405d273dafd4ddc4))
* add public repository scan pages ([1ce6b12](https://github.com/Rasputin-AI/rasputin/commit/1ce6b12e63d51503e441dbc49b73ad6ecdaa2743))
* add repository scanning reports ([af75b9a](https://github.com/Rasputin-AI/rasputin/commit/af75b9aebb540eb40fca1e6dfdad29ebf21a47c8))
* added project plugin to centralize access ([50d585c](https://github.com/Rasputin-AI/rasputin/commit/50d585c8f51ab869187dcc6084b0d622175b1ee0))
* embed investigations in error groups ([5ee8f43](https://github.com/Rasputin-AI/rasputin/commit/5ee8f4399805201325ac9ca4a9b1650dd2deda84))
* link landing page to GitHub repository ([33547c8](https://github.com/Rasputin-AI/rasputin/commit/33547c8476a2c490cf54354f53e151cc9cffd86e))
* redesign error group navigation ([b649bbe](https://github.com/Rasputin-AI/rasputin/commit/b649bbe8eac7fcc7ade41295876e3b18f93c22ed))
* redesign execution type details ([ff7bfc3](https://github.com/Rasputin-AI/rasputin/commit/ff7bfc3404e377d0d52ec08cfa1076d2a9dbdf1e))
* redesign function explorer ([a72c972](https://github.com/Rasputin-AI/rasputin/commit/a72c972b34282f7cced2530f8b5b3368024107b8))
* restructure runtime recorder docs ([b6864f5](https://github.com/Rasputin-AI/rasputin/commit/b6864f57a17a13a222e1a8281bf3dbfd1482e9b6))
* show deployments in execution history ([aa87e07](https://github.com/Rasputin-AI/rasputin/commit/aa87e0796632b9995c14db690151605d404b160e))
* use published SDK analyzer package ([3f7868b](https://github.com/Rasputin-AI/rasputin/commit/3f7868b78bdc7b26d57c9240326172533f7b9c30))


### Bug Fixes

* preserve Tailwind layer order in production ([2cf93d1](https://github.com/Rasputin-AI/rasputin/commit/2cf93d1c2bd24fcf4153ac005ebf2be30009ca56))


### Documentation

* enable sampled duration recording by default ([62f69bf](https://github.com/Rasputin-AI/rasputin/commit/62f69bfc8a04fb4b73b51f320f6d0ed263e62232))
* update self-hosted release versions ([6af884b](https://github.com/Rasputin-AI/rasputin/commit/6af884b4530835dfcaa21a86a2fb9d3d23edf34c))


### Code Refactoring

* centralize docs redirect handling ([29f0c29](https://github.com/Rasputin-AI/rasputin/commit/29f0c29dc6f2bb85e653bf036934e13d69eee3d4))
* move MCP queries into API layer ([808430d](https://github.com/Rasputin-AI/rasputin/commit/808430d76b214bff1208bafc15af00e3da7ec397))
* remove repository scan tooling ([d866a4b](https://github.com/Rasputin-AI/rasputin/commit/d866a4b2461ee1a31a5d3ad5e35778488e4420be))

## 1.4.0 (2026-11-28)


### Features

* add captured execution input support
* add Express SDK documentation support
* add Fastify SDK documentation support
* add function level metrics
* add Hono SDK documentation support
* add privacy policy and terms pages
* add project context and GitHub links
* add self-hosting documentation and setup guide
* added a composio integrations and an org integrations page
* added a composio integrations and an org integrations page
* added a functions details drawer view
* added a last used badge to the auth page
* added a new mcp tool for agent onboarding
* added a set feature flags for cloud/self-hosted version
* added an agent onboarding page
* added an executions tab with the ability to capture runtime recordings dynamically
* added execution level metrics
* added executions related to a selected function in the function detail drawer
* added functions tab to executions details page
* added md aliases, improved canonical url reliability, other seo stuff
* added org pricing schemas
* added overview tab to the executions page
* added pricing to Rasputin
* added self host docker compose file
* added the backend implementation for the new pricing logic
* added the function level metrics logic
* added time range filters
* created a blog page with an intro to rasputin blog post
* created initial version of the functions page
* implemented MCP server
* restrict public pages in self-hosted mode
* scope dashboard data and outbound alerts by environment
* simplify onboarding and send welcome emails
* updated the documentations page to include an MCP page
* updated the landing page to better fit the new framing of Rasputin
* updated the opencode session and investigation logic to include integrations


### Bug Fixes

* fixing headline edge case where it adds occurrence count to headline
* fixing metrics dogfood loop bug
* fixing triaging error swarm edge case
* load project context by context ID
* made new pricing logic more reliable and fixed some issues with it


### Performance

* added runtime diagnostics and fixed logger bug
* updated list functions to make it faster and removed p95 sort as it was too slow


### Documentation

* document local development setup and update readme files
* require Hono 4.8+ for instrumentation
* update Rasputin introduction post


### Code Refactoring

* added instrumentation preflight endpoint to skip already uploaded manifests
* deprecated admin app
* deprecated browser artifacts and slimmed instrumentation
* deprecated request access page/tables and removed beta copywriting
* extract metrics storage query
* improved UX of executions type page
* improved UX of replay debugger
* made environment column an enum
* made list functions query faster and removed jev based redaction from ingest endpoint
* made the project/org pages render once on page load
* minimized the size of manifests and artifacts
* moved code around to better organize things
* removed error spiking alerts and related logic
* removed internal alert logic
* removed opencode proxy
* removed total duration column and updated documentation for SDK
* removed unused fields from content field in artifacts/manifests
* reverted navigation behavior to fetch data on page load instead of caching it on frontend
* simplified the sync endpoint and removed unused table
* updated docs, rasputin tracks untracked functions in worker/api, removed backfill script
* updated occurrence runtime schema and replay debugger to handle missing function durations
* updated pricing plans and removed deactivated projects logic
* updated status endpoint so it does not get collected by rasputin metrics
* updated the landing page
* updated the UI heirarchy so we have an org and project view
* updated the UI of the pricing and usage pages
* updated the way we handle environment variables, deprecated aws bedrock logic
* updated urls so they can be configured for self hosted version

## 1.3.0 (2026-10-15)


### Features

* add error group deploy resolution, pending resolve UI, and silence sweep
* added a new queue for manifests and artifact healing
* added a security section in the documentation
* added a terminal view in investigation page so user can see what the agent is doing
* added a verification layer to investigations
* added an instrumentation manifest retry mechanism for unresolved manifests
* added chat based workflow in investigation page
* added more org related capabilities
* added og tags to head component
* added posthog to web app
* added the ability for users to mark an error as noise
* finalized the new refactored version of the investigation flow
* phase 1 of updated investigation workflow complete
* phase 2 of updated investigation workflow complete
* phase 3 of updated investigation workflow complete
* polished up the UI and UX of the investigation flow
* redact captured secrets at ingest before grouping


### Bug Fixes

* /dashboard route missing
* fixed a small bug in documentation page
* fixed annoying UI flicker issue in replay debugger
* fixed edge case where if user tried to launch investigation for nonexistent commit it breaks
* fixed hibernation issue and git related issue with .rasputin folder
* fixed issue with generating a PR fix for fix generated patches
* fixed performance issue in replay debugger and added resolved to history timeline
* fixed some resolution specific edge cases
* fixing lint issue
* fixing redis disconnect issue
* fixing turbo repo cache issue
* The landing page's Dashboard button client-navigates to `/dashboard`, which is not a route, so SvelteKit throws `Error: Not found: /dashboard` and the browser SDK reports it. Direct/typed `/dashboard…


### Code Refactoring

* added embedded based grouping as opposed to the old fingerprinting grouping method
* completely deprecated the executable verification feature tied to investigations
* deleted cannot delete last dsn and api key modals
* deprecated investigations page and certain investigation specific fields
* group issues with rag plus jev
* grouped buttons in error page to a single actions button dropdown
* removed dead error group field from database and added org inv limit slack alert
* removed dead legacy code
* started the refactor of the way we store and continue conversations in investigations
* updated deployment CI and upgraded the version of better auth that we use
* updated logic so we only store 5 occurrences and removed reservoir sampling decision
* updated some schemas and made certain endpoints/workflows faster
* updated the documentation page
* updated the way we alert users about new deployments to make it more robust
* updated the way we display breakpoints for unknown callsites
* updated the way we prune artifacts and manifests
* updated ui for the replay debugger

## 1.2.0 (2026-09-26)


### Features

* add message queue
* added a boxd integration
* added a layer of PII scrubbing utilizing jev ai to do so in ingest endpoint
* added a sveltekit sdk
* added investigation and boxd sandbox logic
* added PII and secrets scrubbing
* added support for future browser SDK in error replay ui and schemas
* updated error replay debugger ui and added slack integration


### Bug Fixes

* added logic that cleans up locks on deployment
* fixed edge case for rasputin specific issues
* fixing infinite triage loop when triage chunks too large
* updated rasputin library and fixed some UI inconsistencies in the error replay debugger
* updated rasputin library to more stable version


### Code Refactoring

* added a dsn field and a project settings page
* added a redis/bullmq integration and a new queues package
* added a repo relative path field to browser artifacts
* added a vercel ai gateway integration and deprecated aws bedrock integration
* added the live running investigation logic
* cleaned up a lot of the code from previous investigation implementation
* hardened schemas and fixed weird ui bug in landing page
* made the ingest endpoint scale better when needing to use browser artifacts
* migrated from GCS to Neon object storage and added logic to prune old browser artifacts
* moved repeated code into constants dir
* moved the resolution sweep logic into queues and added rasputin to worker
* removed previous investigation implementation
* removed runtime derivation
* removed the fix investigation table
* updated rasputin version and docs
* updated storing sessions to gzip instead of raw json
* updated sweeper to use the message queue where relevant
* updated the browser artifact table and added zod schema for it
* updated the documentation page to include browser sdk
* updated the documentation page to include sveltekit sdk
* updated the instrumentation manifest post endpoint to make it more scalable
* updated the llm models file and cleaned up model pricing/llm usage records
* updated the notify deploy logic in api
* updated the runtime occurrence schema
* updated the UI replay debugger to align with browser SDK

## 1.1.0 (2026-09-04)


### Features

* added a code snippets table and logic to fetch and store code snippets
* added a debug error UI that utilises runtime state
* added a debug panel that utilises runtime state
* added a documentations page
* added a email allowlist table with invite only guard in auth page
* added a fix agent
* added a fix agent
* added a get error group endpoint
* added a landing page and a way to request access to Rasputin
* added a search runtime state tool to the AI investigation agent and optimized prompt
* added a slack integration
* added an error group page
* added an error groups page
* added an error groups page
* added an onboarding step after sign up
* added continous deployment logic
* added google account linking and google related secrets
* added preview diff ui in the investigation details page
* added rasputin into the project :D
* added runtime recorder to capture runtime state at exception
* added runtime recorder to capture runtime state at exception
* added runtime state tooling to the AI investigation agent
* beautified the investigation page UI and updated PR/message formats
* refactored UI in project page and added investigations tab
* updated the documentations page


### Bug Fixes

* fixed broken CI
* fixed broken test
* fixed bug in sdk
* fixed edge case regarding stale investigations
* fixed issue with error group debug UI showing incorrect runtime state
* fixed out of sync fingerprinting logic
* fixed redundant resolution logic
* fixing CI failures
* fixing CI failures
* fixing tests
* removed confidence clamp, the repo root path field, and fixed edge case when upserting errors


### Code Refactoring

* added a headline field to error groups
* added a monthly error group limit for organizations
* added a onboarding_completed_at field
* added an error group events service
* added an investigations limit reached discord message
* added auto instrumentation support to api service and added auto instrumentation prompt
* added button components to the spike notifications
* added some observability for shallow cloning repos
* added titles to pages
* added truncation reason to truncated ingest messages
* centralized code and removed label/value field from investigation metadata
* finalized refactor
* fixing stale CI issue for one of the fixture tests
* group snapshot episodes
* implemented cross-runtime recorder architecture
* improved deployment logic
* made investigations not run automatically
* made logo not required in onboarding and updated web origin url
* made sure to use the same error group regression logic everywhere we upsert error groups
* made the release field mandatory in the SDK
* moved sdk to seperate repo
* moved the runtime state to its own seperate table
* redesign SDK source identity and manifest verification
* removed discord notification event from investigation evidence
* removed feedback fields from investigation schema
* removed routing attempt counter logic
* removed the 30 minute wall for deploy correlation
* removed the digested_at field from error_groups schema
* removed the error group folding logic
* removed the error group folding logic
* removed the fixtures/eval logic from investigation agent
* removed the follow_up trigger reason and all related logic/fields
* removed the getErrorDetails tool from the AI investigation agent
* removed the volume_spike trigger reason and all related code
* removed unused dashboard page component
* removed unused fields in error group schema
* simplified resolution state for error groups
* updated copywriting of landing page and added a themeswitcher
* updated current schema and added a new error_group_events table
* updated github webhook logic to take into account closed unmerged pull requests
* updated how lock sweep in worker and fixed error group replay double fetch edge case
* updated how we format discord messages
* updated how we format frame for exemplars that we feed the investigation agent
* updated input component with placeholder typing animation
* updated investigations page UI
* updated sdk readme files and made moduleUrl or repoRoot required
* updated SDK so we detect releases better
* updated spike logic to use last_spike_notified_at column instead of last_triggered_at
* updated the announce deployment endpoint to send relevant alerts
* updated the dashboard layout
* updated the documentation page and added documentation buttons in UI
* updated the error group ui page
* updated the manual resolve logic
* updated the request access page so that they use a proper email before submitting
* updated the upsert error group logic so we clear key fields on regression

## 1.0.0 (2026-08-10)


### Bug Fixes

* added new workflow for sdk fixtures
* created a changeset
* fixing CI issue
* gave permissions to CI workflow
* updated the CI workflows again

## Changelog

All notable changes to the Rasputin monorepo (internal app) are documented here.

This file is maintained by [release-please](https://github.com/googleapis/release-please) from [Conventional Commits](https://www.conventionalcommits.org/) on `main`.
