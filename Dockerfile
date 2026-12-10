# syntax=docker/dockerfile:1

# ---- Build -----------------------------------------------------------------
FROM node:24-bookworm-slim AS build
WORKDIR /app

# Install dependencies first so source edits do not invalidate the cache.
COPY server/package.json server/package-lock.json ./server/
COPY client/package.json client/package-lock.json ./client/
RUN npm ci --prefix server && npm ci --prefix client

# Build server (tsc) and client (tsc + vite build).
COPY server ./server
COPY client ./client
RUN npm run build --prefix server && npm run build --prefix client

# ---- Runtime ---------------------------------------------------------------
FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=8787 \
    DATA_DIR=/data
WORKDIR /app

# Production dependencies only.
COPY server/package.json server/package-lock.json ./server/
RUN npm ci --omit=dev --prefix server && npm cache clean --force

# Compiled API + built SPA. app.ts resolves ../../client/dist from server/dist.
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/client/dist ./client/dist

RUN mkdir -p /data && chown -R node:node /app /data
USER node
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/dist/index.js"]
