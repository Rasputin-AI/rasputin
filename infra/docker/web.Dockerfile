# syntax=docker/dockerfile:1
FROM oven/bun:1.4.5-alpine AS prune
WORKDIR /container
RUN bun add -g turbo@2.9.18
COPY . .
RUN turbo prune web --docker

FROM oven/bun:1.4.5-alpine AS installer
WORKDIR /container
COPY --from=prune /container/out/json/ .
RUN --mount=type=cache,id=rasputin-bun-install,target=/root/.bun/install/cache,sharing=locked \
	bun install --frozen-lockfile --ignore-scripts

FROM installer AS build
ARG RASPUTIN_RELEASE
ENV RASPUTIN_RELEASE=$RASPUTIN_RELEASE
COPY --from=prune /container/tsconfig.base.json ./tsconfig.base.json
COPY --from=prune /container/out/full/ .
# Install ignores lifecycle scripts so husky is not run. svelte-kit sync writes
# .svelte-kit/tsconfig.json, which Docker does not copy from the host.
RUN --mount=type=secret,id=RASPUTIN_PROJECT_API_SVELTEKIT_KEY,env=RASPUTIN_PROJECT_API_SVELTEKIT_KEY,required=false \
	cd "packages/~ui" && bun run prepare \
	&& cd /container/apps/web && bun run prepare \
	&& bun run build

FROM installer AS prod
RUN --mount=type=cache,id=rasputin-bun-install,target=/root/.bun/install/cache,sharing=locked \
	bun install --production --frozen-lockfile --ignore-scripts

FROM oven/bun:1.4.5-alpine AS release
WORKDIR /container
COPY --from=prod /container/node_modules ./node_modules
COPY --from=prod /container/packages ./packages
COPY --from=build /container/apps/web/.build ./apps/web/.build
COPY --from=build /container/apps/web/package.json ./apps/web/package.json
# Bun's isolated linker installs app deps under apps/web/node_modules. The build output still
# imports some of them at runtime (e.g. highlight.js).
COPY --from=prod /container/apps/web/node_modules ./apps/web/node_modules
WORKDIR /container/apps/web
EXPOSE 5173
CMD ["bun", "start"]
