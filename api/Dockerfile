# NestJS API for docker-compose (local / demo). Runs migrations then production server.
# Debian slim tends to behave more reliably than Alpine under Docker Desktop (Windows/WSL2).
# If `npm ci` fails with EROFS: free disk space, restart Docker, run `docker builder prune`,
# or retry with legacy builder: set DOCKER_BUILDKIT=0 then `docker compose build api`.
FROM node:20-bookworm-slim

WORKDIR /app

# Writable cache (avoids some /root/.npm overlay issues during large installs)
ENV NPM_CONFIG_CACHE=/tmp/npm-cache

COPY package.json package-lock.json ./
RUN mkdir -p /tmp/npm-cache \
  && npm ci --no-audit --no-fund

COPY . .
RUN npm run build

EXPOSE 3000

ENV NODE_ENV=production

CMD ["sh", "-c", "npm run migrations:up && npm run start:prod"]
