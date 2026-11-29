# syntax=docker/dockerfile:1
FROM oven/bun:1.4.5-slim AS prune
WORKDIR /container
RUN bun add -g turbo@2.9.18
COPY . .
RUN turbo prune worker --docker

FROM oven/bun:1.4.5-slim AS installer
WORKDIR /container
COPY --from=prune /container/out/json/ .
RUN --mount=type=cache,id=rasputin-bun-install,target=/root/.bun/install/cache,sharing=locked \
	bun install --production --frozen-lockfile --ignore-scripts
COPY --from=prune /container/out/full/ .

FROM oven/bun:1.4.5-slim
USER root
RUN apt-get update \
	&& apt-get install -y --no-install-recommends git ripgrep \
	&& rm -rf /var/lib/apt/lists/*

WORKDIR /container
COPY --from=installer /container/node_modules ./node_modules
COPY --from=installer /container/packages ./packages
COPY --from=installer /container/apps/worker ./apps/worker
# Bun's isolated linker installs app deps under apps/worker/node_modules, not root node_modules.
COPY --from=installer /container/apps/worker/node_modules ./apps/worker/node_modules

WORKDIR /container/apps/worker
USER bun
CMD ["bun", "start"]
