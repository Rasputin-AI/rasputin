import { ROUTES } from '~core/constants';
import { getAutoInstrumentationPrompt } from '../../docs/lib/auto-instrumentation-configuration-prompt';
import { getInstallationConfigurationPrompt } from '../../docs/lib/installation-configuration-prompt';
import { mcpClientGuides, mcpConnectPrompt } from '../../docs/lib/mcp-content';
import { publicSiteUrl as docsUrl } from '../../docs/lib/public-site-url';
import { codingAgentPrompt } from '../../docs/lib/release-configuration-prompt';
import {
	deriveCreateScopeExample,
	deriveExecutionTraceExample,
} from '../../docs/lib/runtime-recorder-content';
import { ignoreFileExample } from '../../docs/lib/security-content';
import { sveltekitConfigureReleasesPrompt } from '../../docs/lib/sveltekit-configure-prompt';
import { sveltekitInstallationConfigurationPrompt } from '../../docs/lib/sveltekit-installation-configuration-prompt';
import { sveltekitBackgroundJobScopeExample } from '../../docs/lib/sveltekit-runtime-recorder-content';
import { sveltekitRuntimeRecorderPrompt } from '../../docs/lib/sveltekit-runtime-recorder-prompt';

const mcpClientSetupMarkdown = mcpClientGuides
	.map((guide) => {
		const blocks = [`### ${guide.label}`, '', guide.intro];

		if (guide.command) {
			blocks.push('', `\`\`\`${guide.command.language}`, guide.command.code, '```');
		}

		if (guide.config) {
			blocks.push('', `\`\`\`${guide.config.language}`, guide.config.code, '```');
			if (guide.config.caption) {
				blocks.push('', guide.config.caption);
			}
		}

		blocks.push('', guide.after);
		return blocks.join('\n');
	})
	.join('\n\n');

export const agentOnboardingSkillMarkdown = `# Rasputin

This page is for AI agents. It is the complete install, release, instrumentation, and MCP setup guide in one place. Human documentation: ${docsUrl(ROUTES.web.documentation.root)}

Rasputin helps developers and coding agents understand what software does in production. The SDK reports errors and associates them with the environment and the Git commit that is running. Server instrumentation powers performance metrics (latency, call counts, and failures per function) and runtime recordings (function calls, arguments, return values, and exceptions).

Error reporting works without instrumentation. Recordings attach automatically when an execution fails. A developer or agent can also start Capture for the next matching executions. Investigations clone the application's connected GitHub repository at the failing release. The human connects GitHub in the Rasputin dashboard; do not configure that in application code.

## How to work

Inspect the repository before editing. Configure exactly one service per run. If several services exist, list them and ask which one to integrate. Make the smallest safe change. Do not add helper modules, extra files, or unrelated refactors.

Work in this order for the chosen service:

1. Credentials: the human must have a DSN and a project API key.
2. Install the matching SDK and create the client.
3. Configure the release Git SHA so events are not dropped.
4. Instrumentation (server only) so Rasputin can collect performance metrics and runtime recordings. Skip this step if the runtime is unsupported, or if the user asked only for error reporting.
5. MCP, if this agent should inspect Rasputin data in the current harness.

Pending MCP setup must not block SDK work. Pending SDK work must not block MCP.

Involve the human only for account creation, dashboard secrets, GitHub connection, and platform controls you cannot operate.

## Credentials

Do not invent or hardcode a DSN or project API key. A blank project API key leaves privileged SDK operations inert. A missing, blank, or non-SHA release leaves the SDK inert and it will not send events.

Ask the human to sign up or sign in at ${docsUrl(`${ROUTES.web.auth}?mode=sign-up`)}, create a project, and copy values from project settings:

| Value | Env | Secret? | Where it goes |
| --- | --- | --- | --- |
| Project DSN | \`RASPUTIN_DSN\` | No. Ingest-only. | Server SDK init |
| Project API key | \`RASPUTIN_PROJECT_API_KEY\` | Yes | Server init, Vite plugin, deploy announcement. Never \`VITE_\` or \`PUBLIC_\`. Never frontend source. |
| Release | \`RASPUTIN_RELEASE\` or a platform Git SHA variable | No | Must be the full Git commit SHA of the code being built and deployed |

Tell the human where to set each value at runtime or during the production build. Do not use a project API key for application ingest.

## Choose the SDK

| If the service is | Package | Path |
| --- | --- | --- |
| Long-running Node.js | \`@rasputin-ai/node\` | [Node.js and Bun](#path-nodejs-and-bun) |
| Long-running Bun | \`@rasputin-ai/node\` | [Node.js and Bun](#path-nodejs-and-bun) |
| Elysia | \`@rasputin-ai/elysia\` | [Elysia](#path-elysia) |
| Express 5 | \`@rasputin-ai/express\` | [Express](#path-express) |
| Fastify 5.12.8+ | \`@rasputin-ai/fastify\` | [Fastify](#path-fastify) |
| Hono 4.8+ | \`@rasputin-ai/hono\` | [Hono](#path-hono) |
| Koa 2 or 3 | \`@rasputin-ai/koa\` | [Koa](#path-koa) |
| SvelteKit with adapter-node | \`@rasputin-ai/sveltekit\` | [SvelteKit](#path-sveltekit) |
| Serverless or edge (AWS Lambda, Vercel/Netlify functions, Cloudflare Workers, Deno, adapter-vercel, adapter-netlify, and similar) | n/a | Stop. Rasputin needs a long-running Node or Bun process. Make no file changes for that service and say so. |

A SvelteKit app uses \`@rasputin-ai/sveltekit\` only. Do not add \`@rasputin-ai/node\` to it. Rasputin does not monitor browser or SPA clients.

\`environment\` must be exactly one of: \`local\`, \`staging\`, \`production\`. Do not use \`NODE_ENV\` values such as \`development\` or \`test\`. Enable sending events only in staging or production.

Follow the matching path below. Each path's install, release, and instrumentation sections are complete. Do not skip to instrumentation before the client exists.

---

## Path: Node.js and Bun

Bun uses the same \`@rasputin-ai/node\` package. Bun-specific human docs: ${docsUrl(ROUTES.web.documentation.sdks.bun.installation)}

### Install

${getInstallationConfigurationPrompt('node')}

### Configure releases

${codingAgentPrompt}

### Instrumentation

${getAutoInstrumentationPrompt('node')}

---

## Path: Elysia

HTTP requests are scoped by the Elysia plugin. Register that plugin as early as possible in the chain. Do not wrap HTTP handlers with \`execution.createScope()\`.

### Install

${getInstallationConfigurationPrompt('elysia')}

### Configure releases

${codingAgentPrompt}

### Instrumentation

${getAutoInstrumentationPrompt('elysia')}

---

## Path: Express

Express 5 only. HTTP requests are scoped by \`requestMiddleware\`. Register \`requestMiddleware\` first, before parsers and routes. Register \`errorMiddleware\` after routes and before the app's final error handler. Do not wrap HTTP handlers with \`execution.createScope()\`.

### Install

${getInstallationConfigurationPrompt('express')}

### Configure releases

${codingAgentPrompt}

### Instrumentation

${getAutoInstrumentationPrompt('express')}

---

## Path: Fastify

Fastify 5.12.8+ only, on a long-running Node or Bun process. HTTP requests are scoped by \`plugin\`. Register with \`await app.register(plugin)\` before routes and route plugins. Do not wrap HTTP handlers with \`execution.createScope()\`.

### Install

${getInstallationConfigurationPrompt('fastify')}

### Configure releases

${codingAgentPrompt}

### Instrumentation

${getAutoInstrumentationPrompt('fastify')}

---

## Path: Hono

Hono 4.8+ only, on a long-running Node or Bun process. HTTP requests are scoped by \`middleware\`. Register \`app.use(middleware)\` once, before other middleware and routes. Do not wrap HTTP handlers with \`execution.createScope()\`.

### Install

${getInstallationConfigurationPrompt('hono')}

### Configure releases

${codingAgentPrompt}

### Instrumentation

${getAutoInstrumentationPrompt('hono')}

---

## Path: Koa

Koa 2 or 3 only, on a long-running Node or Bun process. HTTP requests are scoped by \`middleware\`. Register \`app.use(middleware)\` once, as the first middleware, before error handlers, body parsers and routes. Do not wrap HTTP handlers with \`execution.createScope()\`.

### Install

${getInstallationConfigurationPrompt('koa')}

### Configure releases

${codingAgentPrompt}

### Instrumentation

${getAutoInstrumentationPrompt('koa')}

---

## Path: SvelteKit

Requires adapter-node on a long-running Node process. The Vite plugin instruments SSR modules only. \`rasputinServerHooks\` scopes each HTTP request. Do not wrap \`handle\`, \`load\`, actions, or \`+server.ts\` with a scope.

### Install

${sveltekitInstallationConfigurationPrompt}

### Configure releases

${sveltekitConfigureReleasesPrompt}

### Instrumentation

${sveltekitRuntimeRecorderPrompt}

For cron, queues, and other non-HTTP entrypoints, open a scope on the server runtime from \`node()\`:

\`\`\`typescript
${sveltekitBackgroundJobScopeExample}
\`\`\`

---

## Runtime recorder API

Use this after the client exists. Do not use \`execution.run()\`. That API no longer exists.

An **execution** groups instrumented calls for one scoped run of work: HTTP, jobs, scheduled tasks, or a custom \`kind\` you define. Recorder state lives only inside that scope. Rasputin attaches it when the work fails, and can save matching executions when Capture is active.

| kind | Use for |
| --- | --- |
| \`http\` | One HTTP request (\`method\`, \`route\`, and \`status\` when you scope it yourself) |
| \`job\` | One background or queue worker iteration |
| \`scheduled\` | One cron or scheduled run. Use a stable name. |
| \`custom\` | Other work that does not fit the kinds above |

\`scope.run()\` only enters the recording's async context and returns exactly what the callback returned. It does not wrap, replace, or observe Promises. The caller owns \`await\`, \`observeError\`, \`captureException\`, and \`finish()\`.

Node.js / Bun:

\`\`\`typescript
${deriveCreateScopeExample('node')}
\`\`\`

If automatic instrumentation is not available (for example webpack or Next.js), wrap functions with \`execution.trace()\` inside a scope. Identity is source path and function name; add \`@line:col\` when names collide:

\`\`\`typescript
${deriveExecutionTraceExample('node')}
\`\`\`

Automatic instrumentation support (Node.js 22.15+ or Bun 1.3+). \`<sdk>\` is the Rasputin package the app already imports, such as \`@rasputin-ai/node\` or \`@rasputin-ai/express\`.

| How the app runs | Setup |
| --- | --- |
| Bundled with Vite (SSR), Rolldown, tsdown, or Rollup | \`rasputin()\` from \`<sdk>/bundler\` |
| Bundled with esbuild or tsup | \`rasputin()\` from \`<sdk>/esbuild\`. tsup needs \`sourcemap: true\`. |
| Compiled with \`tsc\` to one file per source file | \`rasputin-instrument dist\` after \`tsc\` |
| Bun without a build step | \`bun --preload <sdk>/instrument/bun\` |
| Node.js without a build step (JavaScript files) | \`node --import <sdk>/instrument/node\` |
| SvelteKit 2 with adapter-node | \`@rasputin-ai/sveltekit/vite\` |
| webpack, Next.js, \`bun build\` | Not supported. Use \`execution.trace()\`. |
| tsx, custom Node loaders, Node's built-in TypeScript | Not supported |
| Serverless and edge | Not supported |

Full setup, including each bundler's requirements: [Instrument your code](${docsUrl(ROUTES.web.documentation.sdks.node.runtimeRecorder.setup)}).

Prefer a build step in production. Use \`--preload\` / \`--import\` only when there is none.

Adaptive recording is the default: it records calls and timings without values until a qualifying error, then captures values for matching executions for \`dynamicFullCaptureDurationMs\` (default 1 hour). HTTP 4xx responses do not turn on full capture. Set \`alwaysCaptureValues: true\` to capture arguments and returns from the start.

\`\`\`typescript
executionRecorder: {
  redactKeys: ['customerEmail'],
  excludeSources: ['src/logger/**'],
}
\`\`\`

Each snapshot is capped at 256 KiB. Tune \`maxEventsPerExecution\`, \`maxDepth\`, \`maxObjectKeys\`, \`maxArrayElements\`, \`maxStringLength\`, and \`maxSerializedValueBytes\` only when the developer asked.

## Capture errors

Uncaught errors report automatically on a long-running Node or Bun process. SvelteKit server \`handleError\` reports unexpected server failures. SvelteKit \`error()\`, \`redirect()\`, and \`fail()\` are not reported.

Call \`captureException\` for errors you handle yourself. To attach recorder evidence, pass \`observation\` from \`scope.observeError(error)\`.

Events send in the background. Long-running servers flush on their own. Call \`flush\` before a script or one-off process exits.

## Security

Traffic from the SDK to Rasputin is HTTPS/TLS. Data stays in the customer's organization. Rasputin does not sell it and does not use it to train models. Investigations and error grouping call third-party LLM APIs under zero data retention.

Values whose property names look like secrets (\`password\`, \`cookie\`, \`authorization\`, \`secret\`, and similar) are redacted at ingest by property name. Secret-shaped strings in messages or unnamed fields are not classified. Add extra names with \`executionRecorder.redactKeys\` (case-insensitive).

Skip a file with this comment at the top. Nothing in that file is recorded:

\`\`\`typescript
${ignoreFileExample}
\`\`\`

To skip a folder or function without a comment, add a glob or pattern to \`executionRecorder.excludeSources\`.

## MCP

Use this when the agent should inspect organizations, projects, errors, investigations, execution metrics, and recordings, or start Capture for the next matching executions. The SDK must already be sending production data for those tools to be useful.

${mcpConnectPrompt}

${mcpClientSetupMarkdown}

The agent only sees projects the signed-in human can access. Read covers organizations, projects, errors, recordings, investigations, and metrics. Write starts Capture for the next matching executions.

## Human documentation

- [Documentation home](${docsUrl(ROUTES.web.documentation.root)})
- [MCP](${docsUrl(ROUTES.web.documentation.mcp)})
- [Compatibility](${docsUrl(ROUTES.web.documentation.sdks.compatibility)})
- [Node.js install](${docsUrl(ROUTES.web.documentation.sdks.node.installation)})
- [Node.js releases](${docsUrl(ROUTES.web.documentation.sdks.node.releaseSetup)})
- [Node.js instrumentation](${docsUrl(ROUTES.web.documentation.sdks.node.runtimeRecorder.setup)})
- [Bun install](${docsUrl(ROUTES.web.documentation.sdks.bun.installation)})
- [Elysia install](${docsUrl(ROUTES.web.documentation.sdks.elysia.installation)})
- [Express install](${docsUrl(ROUTES.web.documentation.sdks.express.installation)})
- [Hono install](${docsUrl(ROUTES.web.documentation.sdks.hono.installation)})
- [Koa install](${docsUrl(ROUTES.web.documentation.sdks.koa.installation)})
- [SvelteKit install](${docsUrl(ROUTES.web.documentation.sdks.sveltekit.installation)})
- [SvelteKit releases](${docsUrl(ROUTES.web.documentation.sdks.sveltekit.releaseSetup)})
- [SvelteKit executions](${docsUrl(ROUTES.web.documentation.sdks.sveltekit.runtimeRecorder.executions)})
- [Redaction](${docsUrl(ROUTES.web.documentation.sdks.node.security.redaction)})
`;
