<p align="center">
  <img src=".github/rasputin-banner.png" alt="Rasputin" width="100%" />
</p>

# Rasputin

Rasputin is a runtime intelligence platform. It captures how Node.js and Bun applications actually run in production.

[Website](https://rasputinai.dev) · [Docs](https://rasputinai.dev/docs) · [JavaScript SDK](https://github.com/Rasputin-AI/rasputin-javascript-sdk) · [Self-hosting](https://rasputinai.dev/docs/self-host)

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE.md)

## Main features

- **Runtime metrics** — Track latency, call counts, and failures across routes, jobs, other types of executions and even functions themselves.
- **Runtime recording** — Inspect the calls, arguments, return values, and exceptions from a real execution. Capture failures automatically or record a run on demand.
- **Error monitoring** — Related failures roll up into one issue, even when the messages do not match exactly.
- **Debugging agent** — Rasputin investigates errors in a sandbox using recorded evidence, deployed code, and connected tools, then can propose a fix for review.
- **MCP** — Power your agent with our [MCP server](https://rasputinai.dev/docs/mcp) to inspect errors, metrics, recordings, and investigations from your editor. You can even use the agent to use the MCP to investigate issues by creating on demand recordings and report what it's discovered directly to you

## Getting started

1. Create an account at [rasputinai.dev](https://rasputinai.dev).
2. Create a project and copy its DSN and project API key.
3. Install an SDK and initialize it in your service:

```bash
npm install @rasputin-ai/node
```

```ts
import { RasputinInit } from '@rasputin-ai/node';

const rasputin = RasputinInit({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
});
```

Full setup, including the runtime recorder and other frameworks, is in the [documentation](https://rasputinai.dev/docs).

## SDKs

Rasputin supports long-running Node.js and Bun servers. It is not supported on serverless or edge runtimes.

| Package | Docs |
| --- | --- |
| [`@rasputin-ai/node`](https://www.npmjs.com/package/@rasputin-ai/node) | [Node.js](https://rasputinai.dev/docs/sdks/node/installation) · [Bun](https://rasputinai.dev/docs/sdks/bun/installation) |
| [`@rasputin-ai/elysia`](https://www.npmjs.com/package/@rasputin-ai/elysia) | [Elysia](https://rasputinai.dev/docs/sdks/elysia/installation) |
| [`@rasputin-ai/express`](https://www.npmjs.com/package/@rasputin-ai/express) | [Express](https://rasputinai.dev/docs/sdks/express/installation) |
| [`@rasputin-ai/fastify`](https://www.npmjs.com/package/@rasputin-ai/fastify) | [Fastify](https://rasputinai.dev/docs/sdks/fastify/installation) |
| [`@rasputin-ai/hono`](https://www.npmjs.com/package/@rasputin-ai/hono) | [Hono](https://rasputinai.dev/docs/sdks/hono/installation) |
| [`@rasputin-ai/koa`](https://www.npmjs.com/package/@rasputin-ai/koa) | [Koa](https://rasputinai.dev/docs/sdks/koa/installation) |
| [`@rasputin-ai/sveltekit`](https://www.npmjs.com/package/@rasputin-ai/sveltekit) | [SvelteKit](https://rasputinai.dev/docs/sdks/sveltekit/installation) |

The published packages live in [rasputin-javascript-sdk](https://github.com/Rasputin-AI/rasputin-javascript-sdk).

## Self-hosting

You can run Rasputin on a Linux x86-64 server with Docker Compose. See the [self-hosting guide](https://rasputinai.dev/docs/self-host).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how we take pull requests, and [DEVELOPMENT.md](DEVELOPMENT.md) to run the apps locally.

## License

Copyright (c) 2026 Rasputin AI. Released under the [Apache License 2.0](LICENSE.md).
