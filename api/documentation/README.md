# Mini Payment Operations Dashboard — Documentation

This folder documents the **home assignment** (“Mini Payment Operations Dashboard”) built on top of the [nestjs-starter-kit](https://github.com/rodion-arr/nestjs-starter-kit).

## Documents

| Document | Description |
|----------|-------------|
| [Project requirements](./project-requirements.md) | Full assignment spec: features, roles, data models, rules |
| [Architecture](./architecture.md) | Repository layout, NestJS modules, database schema |
| [API reference](./api-reference.md) | HTTP endpoints, auth, and role matrix |
| [Implementation status](./implementation-status.md) | What is done vs. what remains (backend & frontend) |
| [Implementation plan](./implementation-plan.md) | Phased plan to close assignment gaps |
| [Getting started](./getting-started.md) | Local setup, migrations, Swagger |

## Quick context

- **Theme:** Lightweight transaction management for customers, wallets, approvals, and audit logs.
- **Backend (this repo):** NestJS, PostgreSQL, TypeORM — lives in `api/`.
- **Frontend (required by assignment):** React, Tailwind CSS, React Query — **not started** in this monorepo yet; only `api/` exists today.
- **Starter base:** JWT auth, Dockerized Postgres/Redis, Swagger, DTO validation, request logging interceptor, health checks.

Start with [project requirements](./project-requirements.md) for the target behavior, then [implementation status](./implementation-status.md) for the current gap list.
