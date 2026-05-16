# Nest.js starter kit

[![Test](https://github.com/rodion-arr/nestjs-starter-kit/actions/workflows/test.yml/badge.svg)](https://github.com/rodion-arr/nestjs-starter-kit/actions/workflows/test.yml) [![codecov](https://codecov.io/gh/rodion-arr/nestjs-starter-kit/branch/main/graph/badge.svg?token=NGR0C23CMW)](https://codecov.io/gh/rodion-arr/nestjs-starter-kit)

This is a starter kit for typical Nest.js REST API project.

## Team guide

The **runnable application** lives under **`api/`**. Install dependencies, run migrations, and start the server **from `api/` only** (there is no `package.json` at the repository root).

### Quick start

1. **Infrastructure (Postgres, Redis, MailHog)** — from repo root:

   ```bash
   cd .docker-node-api
   docker compose up -d
   ```

   Postgres is exposed on the host as **`localhost:5433`** (container port `5432`). Match this in `api/.env` with `DB_HOST=localhost` and `DB_PORT=5433` (see `api/.env.example`).

2. **API** — from `api/`:

   ```bash
   cd api
   cp .env.example .env    # first-time only; adjust secrets and ports if needed
   npm ci
   npm run migrations:up
   npm run db:seed         # optional: demo admin/operators/customers (password: userpass123)
   npm run start:dev
   ```

3. **URLs**

   | Service | URL |
   |---------|-----|
   | REST API | http://localhost:3000 |
   | Swagger | http://localhost:3000/api |
   | Health | http://localhost:3000/health |
   | MailHog | http://localhost:8025 |

A longer walkthrough (smoke tests, script table) is in **[getting-started.md](./getting-started.md)**.

### Repository layout

```
nestjs-starter-kit/
├── .docker-node-api/       # docker compose: db, redis, mailhog (+ optional api service)
├── api/                    # NestJS app — all npm scripts run here
│   ├── src/                # Application code (modules below)
│   ├── scripts/seed.ts     # Demo data (npm run db:seed)
│   ├── documentation/      # Architecture & API reference
│   ├── type-orm.config.ts
│   └── package.json
├── docs/                   # Product / frontend roadmap notes
├── getting-started.md      # Step-by-step setup (mirrored under api/documentation/)
└── README.md               # This file
```

**Main Nest modules** (`api/src/`): `user` (JWT auth, register/login), `customer` (CRUD, wallet, soft delete), `transaction` (create / approve / reject with DB transactions), `audit` (activity logs), `common` (global exception filter, roles), `health`, `logger`, `app-cache`, `db` (TypeORM migrations). Deeper module map and schema: **[api/documentation/architecture.md](./api/documentation/architecture.md)**. Endpoint summary: **[api/documentation/api-reference.md](./api/documentation/api-reference.md)**.

### Theme: Mini Payment Operations Dashboard

Backend features built on this starter: **customers** (wallet balance, status), **transactions** (deposit / withdrawal, pending → approved/rejected), **role-based access** (admin vs operator), and **audit logging**. A React + Tailwind + React Query frontend is **not** in this repo yet; see `docs/` for roadmap if applicable.

## Motivation

The main goal of this project is to provide fully functional [Nest.js](https://nestjs.com/) app which can be used as a started kit for creating your own REST APIs.

Usually it is not enough to just run `$ nest new project` and start writing required business logic. Nest.js provides a minimal application out of the box with only one controller and service. In most cases it is required to pull and setup a bunch of additional packages from Nest.js ecosystem like `typeorm`, `passport`, `cache-manager`, DTO validators etc.

This repo provides an already configured REST API project with commonly used Nest.js packages (full list below) so you can just copy it and start writing your business logic and not waste your time for boilerplate configuration.

## Features

- [Team guide](#team-guide)
- [Dockerized local development](#dockerized-local-development)
- [Configuration via ENV variables](#configuration-via-env-variables)
- [Validation via DTO](#validation-via-dto)
- [DB migrations](#db-migrations)
- [Redis cache](#redis-cache)
- [JWT auth with passport.js](#jwt-auth-with-passportjs)
- [Logger with TraceID generation](#logger-with-trace-id-generation)
- [Graceful shutdown](#graceful-shutdown)
- [Automatic APIs documentation with Swagger](#automatic-apis-documentation-with-swagger)
- [Sending emails](#e-mail-service-with-local-mail-trap)
- [Unit tests](#unit-tests)
- [Health check](#health-check)

### Dockerized local development

You are getting fully functional docker environment for development with Postgres DB, Redis and utility services such as local SMTP server. You can spin-up all server dependencies with only 1 command without need of setting up DB and Redis servers manually.

Check out [.docker-node-api](./.docker-node-api), the **[Team guide](#team-guide)** at the top of this README, and the [installation](#installation) section for more details.

### Configuration via ENV variables

According to [12 factor app](https://12factor.net/config) - it is recommended to store application config in Environment Variables. This technique allows you to build the bundle once and deploy it to multiple target server (e.g. QA, Staging, Prod) without code modifications. Each target environment will have different configuration values which application retrieves from environment variables.

This project provides a set of config values out of the box e.g. for connecting to DB and Cache server. Check out [app.module.ts](./api/src/app.module.ts#L14) and [configuration.ts](./api/src/services/app-config/configuration.ts) for more details.

### Validation via DTO

Global [ValidationPipeline](./api/src/main.ts) enabled and requests to APIs are validated via [DTOs](./api/src/user/dto).  

### DB migrations

`TypeORM` DB migrations are already set up for you in [./api/src/db/migrations](./api/src/db/migrations) folder.

To generate new migration run:

```console
npm run migrations:new -- src/db/migrations/Roles
```

To apply migrations run:

```console
npm run migrations:up
```

To revert migrations run:

```console
npm run migrations:revert
```

### Redis cache

[cache-manager](https://github.com/BryanDonovan/node-cache-manager#readme) package with Redis store is available in [app-cache.module.ts](./api/src/app-cache/app-cache.module.ts).

So it is possible to use [`CacheInterceptor`](./api/src/user/user.controller.ts#L50) above you controller methods or classes:

```typescript
  @UseInterceptors(CacheInterceptor)
  @Get()
  async getUsers() {}
```

Or inject `CacheManager` and use it directly:

```typescript
constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

await this.cacheManager.set('test', 'test', {
  ttl: 10, // in seconds
} as any);

await this.cacheManager.get('key');
```

### JWT auth with passport.js

JWT authentication is configured and available to use.

User registration, login and JWT-protected API examples were added in [user.controller.ts](./api/src/user/user.controller.ts)  

### Logger with Trace ID generation

[Pino](https://github.com/pinojs/pino) added as application logger.

Each request to API is signed with unique TraceID and passed to logger via [AsyncLocalStorage](https://nodejs.org/api/async_context.html#class-asynclocalstorage).

Code can be found in [async-storage.middleware.ts](./api/src/global/middleware/async-storage/async-storage.middleware.ts) and [app-logger.service.ts](./api/src/logger/services/app-logger/app-logger.service.ts)

<img width="799" alt="TraceID in logs example" src="https://user-images.githubusercontent.com/5843270/143482882-84c51e0e-0e54-407b-8ed7-cf7b8536f7e3.png">

### Graceful shutdown

Nest.js [shutdown hooks](https://docs.nestjs.com/fundamentals/lifecycle-events#application-shutdown) are enabled.

This starter kit subscribed to `OnModuleDestroy` event and [disconnects](./api/src/app-cache/app-cache.module.ts) from Redis gracefully.

### Automatic APIs documentation with Swagger

Nest.js swagger module configured with the use of [Swagger CLI plugin](https://docs.nestjs.com/openapi/cli-plugin).

API docs are generated with the start of app server automatically and available at [http://localhost:3000/api](http://localhost:3000/api):

<img width="1485" alt="Swagger doc generated" src="https://user-images.githubusercontent.com/5843270/143483373-a0f3fd48-4f27-4d53-9b8f-6b80bc147d48.png">

### E-mail service with local mail trap

Mail service is available out of the box and can be used like this:

Inject in constructor:
```typescript
constructor(
  private readonly mailer: MailService,
) {}
```

Send mail:
```typescript
await this.mailer.send({
  to: 'to-mail@example.com',
  from: this.mailer.from(),
  subject: 'User registered',
  text: 'Mail body',
});
```

You can check sent mails by opening http://localhost:8025/ and browse MailHog UI.

![MailHog UI](https://user-images.githubusercontent.com/5843270/143854275-1415cf0d-0003-4744-9f25-4649a1b406c9.png)

Powered by [nodemailer](https://www.npmjs.com/package/nodemailer).

### Unit tests

All code added in the project is covered with [unit tests](https://github.com/rodion-arr/nestjs-starter-kit/search?q=describe).

You can find useful tests examples of:

- DB repository mock [(auth.service.spec.ts)](./api/src/user/services/auth/auth.service.spec.ts). Search for `getRepositoryToken`.
- Controller test [(user.controller.spec.ts)](./api/src/user/user.controller.spec.ts)
- Middleware test [(async-storage.middleware.spec.ts)](./api/src/global/middleware/async-storage/async-storage.middleware.spec.ts)
- Service test [(jwt.service.spec.ts)](./api/src/user/services/jwt/jwt.service.spec.ts)

## Health check

Health check endpoint is available at [http://localhost:3000/health](http://localhost:3000/health) and returns 200 OK if server is healthy. This endpoint also checks DB and Redis connections.

## Installation

### Prerequisites

- **Docker Desktop** (for Postgres, Redis, MailHog via Compose)
- **Node.js ≥ 18.19** (see `api/package.json` → `engines`)

### Getting started

Clone the repository, then start dependencies and the API **from `api/`**:

```console
git clone https://github.com/rodion-arr/nestjs-starter-kit.git
cd nestjs-starter-kit/.docker-node-api
docker compose up -d
cd ../api
cp .env.example .env
```

Ensure `api/.env` matches your Docker ports (default Postgres from host: **`DB_PORT=5433`**, **`DB_HOST=localhost`**). Set `JWT_SECRET` and any other values from `.env.example`.

```console
npm ci
npm run migrations:up
npm run db:seed
```

`db:seed` is optional; it loads demo users (e.g. `admin@gmail.com` / `operator1@gmail.com`) and customers. Shared password: **`userpass123`**.

**Development (watch mode):**

```console
npm run start:dev
```

**Production-style (single run):**

```console
npm run build
npm run start:prod
```

For curl examples, troubleshooting, and the full script list, use **[getting-started.md](./getting-started.md)**.
