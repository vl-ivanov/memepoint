#syntax=docker/dockerfile:1.4
# Base stage for dev and build
FROM node:22-alpine as builder_base

EXPOSE 8030
ENV PORT=8030
ENV PNPM_HOME="/root/.local/share/pnpm"
ENV PATH="$PNPM_HOME/bin:$PATH"
ENV CI=true
RUN npm install pm2 -g
ENV PM2_PUBLIC_KEY k9w24kwii01ahch
ENV PM2_SECRET_KEY chsahszrmtttu16

# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache libc6-compat

WORKDIR /srv/app

RUN corepack enable && \
    corepack prepare --activate pnpm@latest && \
    pnpm config -g set store-dir /root/.pnpm-store

# Deps stage, preserve dependencies in cache as long as the lockfile isn't changed
FROM builder_base AS deps

COPY --link package.json ./
COPY --link . .

RUN pnpm install --frozen-lockfile
RUN pnpm add -g pm2

# Development image
FROM deps AS dev

ENV NODE_ENV=development
COPY --link pnpm-lock.yaml ./

CMD ["sh", "-c", "pnpm install -r; pnpm start"]

# Production image, copy all the files
FROM builder_base AS prod

ENV NODE_ENV=production

COPY --from=deps /srv/app/ .

CMD ["sh", "-c", "pm2-runtime", "app.js"]
