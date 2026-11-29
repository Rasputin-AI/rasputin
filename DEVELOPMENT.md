# Local development

This is how to run the Rasputin monorepo on your machine. How we take pull requests is in [CONTRIBUTING.md](CONTRIBUTING.md).

The published JavaScript SDKs live in [rasputin-javascript-sdk](https://github.com/Rasputin-AI/rasputin-javascript-sdk).

## Prerequisites

| Tool | Notes |
|------|-------|
| [Bun](https://bun.sh) | `1.4.5` (see `packageManager` in root `package.json`) |
| [Docker](https://docs.docker.com/get-docker/) | Local Redis via `docker-compose.yml` |
| [dbmate](https://github.com/amacneil/dbmate) | Only needed when adding or applying migrations |
| [Neon](https://neon.tech) | Postgres — use your personal branch |

## Setup

### 1. Clone the repo

HTTPS:

```bash
git clone https://github.com/Rasputin-AI/rasputin.git
cd rasputin
```

SSH:

```bash
git clone git@github.com:Rasputin-AI/rasputin.git
cd rasputin
```

### 2. Environment

Copy the example env file and add your personal Neon branch connection strings (see [Database](#database)):

```bash
cp .env.example .env
```

The app reads credentials from the process environment. Variables already supplied to the process take precedence over `.env`. Typed groups live in `packages/~env` (`import env from '~env'`).

CI sets `MOCK_ENV=true` so tests do not need Rasputin Cloud credentials. Public web builds do not need those credentials either — leave `RASPUTIN_PROJECT_API_SVELTEKIT_KEY` blank to skip debug-data upload.

### 3. Redis

The API and worker need Redis. From the repo root:

```bash
docker compose up -d
```

That starts Redis on `localhost:6379`. Set this in `.env`:

```env
REDIS_URL=redis://localhost:6379
```

### 4. Install dependencies

```bash
bun install
```

### 5. Run the apps

Start everything (API, web, worker, and email preview) via Turbo:

```bash
bun run dev
```

| App | URL / role |
|-----|------------|
| Web | http://localhost:5173 — dashboard and docs |
| API | http://localhost:3000 — REST API, ingest, auth, hosted MCP (`/mcp`) |
| Worker | Background — detection sweeps, triage, investigations, resolution polling |
| Emails | React Email preview (via `~emails`; port shown in terminal) |

To run a single app:

```bash
bun run --filter web dev
bun run --filter api dev
bun run --filter worker dev
```

Hosted MCP for local Cursor is at `http://localhost:3000/mcp`. See the [MCP docs](https://rasputinai.dev/docs/mcp).

## Database

We use [Neon](https://neon.tech) for Postgres. Create a personal **dev branch** in the Neon console and point your local `.env` at it.

Add both URLs to `.env`:

```env
DATABASE_URL=postgresql://...          # direct connection
DATABASE_URL_POOLED=postgresql://...   # pooled — used by the API at runtime
```

From the Neon console, copy the **direct** connection string for `DATABASE_URL` and the **pooled** connection string for `DATABASE_URL_POOLED`.

A fresh dev branch already has the schema applied. To reset your local data, reset or recreate the branch in the Neon console rather than using `db:reset` (which runs `dbmate drop` and is not suited to Neon).

## Monorepo structure

```
apps/
  api/            Elysia API — ingest, investigations, auth, Discord/GitHub webhooks
  web/            SvelteKit dashboard and docs
  worker/         Background sweeps — regression detection, triage, AI investigations
packages/
  ~core/          Logger, constants, domain types, shared business logic
  ~db/            Kysely client, Zod schemas, database services
  ~env/           Typed runtime configuration (process env + optional repo-root .env)
  ~api/           Eden Treaty typed API client
  ~emails/        React Email templates + Resend sender
  ~ui/            Shared Svelte component library
  ~utils/         Pure utility functions
  ~integrations/  Third-party clients — GitHub, Discord, Vercel AI Gateway
db/               dbmate migrations for app schema (auth tables use auth:migrate)
dev-tools/        Codegen and local helper scripts
infra/
  docker/         Dockerfiles per app
  fly/            Fly.io configs per app
```

Cloud production deploys, Fly secret staging, and Neon pre-deploy snapshots run from the private [rasputin-deploy](https://github.com/Rasputin-AI/rasputin-deploy) repo. The `infra/` files in this tree are the build inputs for those deploys.

Workspace packages are named `~core`, `~db`, and so on. Bun resolves them by package name — no path aliases needed for imports like `import env from '~env'`.

### Schema and type split

| Location | Purpose |
|----------|---------|
| `packages/~db/schemas/` | Zod schemas — source of truth for API validation |
| `packages/~core/data-types/` | Generic domain types (e.g. `PublicFeatures`) |
| `packages/~core/constants/` | Enums, routes |
| `packages/~core/origin/` | Web, API, and MCP origins from deployment mode (`~env`) and runtime public config |
| `apps/api/generated/schemas.ts` | Generated TypeBox schemas (`gen:api-types`) |
| `packages/~api/generated/api-client.ts` | Generated Eden client types (`gen:eden-client`) |
| `packages/~db/types.ts` | Generated Kysely types (`gen:db-types`) |

## Common commands

```bash
bun run dev              # Start all apps (Turbo)
bun run build            # Build web
bun run validate         # Lint + typecheck (run before opening a PR)
bun run typecheck        # Typecheck all packages
bun run lint             # Biome lint
bun run format           # Biome format

bun run db:migrate       # Apply dbmate migrations (app schema)
bun run db:rollback      # Roll back last dbmate migration
bun run db:new <name>    # Create new dbmate migration
bun run db:dump          # Dump schema to db/schema.sql

bun run auth:migrate     # Apply Better Auth schema (users, sessions, etc.)

bun run gen:db-types     # Regenerate Kysely types after schema changes
bun run gen:api-types    # Regenerate TypeBox schemas after Zod changes
bun run gen:eden-client  # Regenerate the web API client types after route changes
```
