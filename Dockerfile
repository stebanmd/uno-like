FROM node:22-slim AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile && pnpm build

FROM base
ENV NODE_ENV=production
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/server/package.json apps/server/tsconfig.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/engine/package.json packages/engine/tsconfig.json packages/engine/
COPY packages/shared/package.json packages/shared/tsconfig.json packages/shared/
RUN pnpm install --frozen-lockfile --prod --filter "@lastcard/server..."
COPY apps/server/src apps/server/src
COPY packages/engine/src packages/engine/src
COPY packages/shared/src packages/shared/src
COPY --from=build /app/apps/web/dist apps/web/dist
RUN mkdir logs && chown node:node logs
USER node
EXPOSE 3000
WORKDIR /app/apps/server
CMD ["node", "--import", "tsx", "src/index.ts"]
