# syntax=docker/dockerfile:1.7
# Multi-stage SSR production container for React Router v7 App Router

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
LABEL org.opencontainers.image.title="modular-saas-frontend" \
      org.opencontainers.image.description="Modular Enterprise Multi-Tenant SaaS Frontend (React Router v7 App Router SSR + DDD + VI/EN)" \
      org.opencontainers.image.source="https://github.com/sudaidoanh/modular-saas-frontend"

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/package.json ./package.json

USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null 2>&1 || exit 1

CMD ["npx", "react-router-serve", "./build/server/index.js"]
