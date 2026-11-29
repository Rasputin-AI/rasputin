# syntax=docker/dockerfile:1
FROM oven/bun:1.4.5-slim AS prune
WORKDIR /container
RUN bun add -g turbo@2.9.18
COPY . .
RUN turbo prune api --docker

FROM oven/bun:1.4.5-slim AS installer
WORKDIR /container
COPY --from=prune /container/out/json/ .
RUN --mount=type=cache,id=rasputin-bun-install,target=/root/.bun/install/cache,sharing=locked \
	bun install --production --frozen-lockfile --ignore-scripts
COPY --from=prune /container/out/full/ .

FROM oven/bun:1.4.5-slim
WORKDIR /container
COPY --from=installer /container/node_modules ./node_modules
COPY --from=installer /container/packages ./packages
COPY --from=installer /container/apps/api ./apps/api
# Bun's isolated linker installs app deps under apps/api/node_modules, not root node_modules.
COPY --from=installer /container/apps/api/node_modules ./apps/api/node_modules
COPY db ./db
COPY .dbmate.yml ./.dbmate.yml
# apps/api/tsconfig.json extends this file, including when auth migrations run in the image.
COPY tsconfig.base.json ./tsconfig.base.json

WORKDIR /container/apps/api
EXPOSE 3000
CMD ["bun", "start"]
