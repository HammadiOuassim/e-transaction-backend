# Getting Started (API)

## Prerequisites

- Node.js **≥ 18.19** (see `api/package.json` engines)
- Docker Desktop (for Postgres, Redis, MailHog)

## 1. Start infrastructure

From the repository root:

```bash
cd .docker-node-api
docker-compose up -d
```

This starts PostgreSQL, Redis, and MailHog per the starter kit.

## 2. Configure the API

```bash
cd api
cp .env.example .env
```

Adjust `DB_*` and `JWT_SECRET` if your Docker ports or credentials differ.

## 3. Install and migrate

```bash
npm ci
npm run migrations:up
```

## 4. Seed demo data (optional)

From the `api/` directory (after migrations):

```bash
npm run db:seed
```

This script is **idempotent**: it upserts users and customers by email and skips seed transactions that already exist (by reference), so you can run it again safely.

It creates:

- **1 admin** and **4 operators** (see `api/scripts/seed.ts` for names and emails)
- **Customers** with varied wallet balances and statuses, plus **sample pending transactions**

**Password for every seeded user:** `userpass123`

**Example logins:** `admin@gmail.com`, `operator1@gmail.com` … `operator4@gmail.com`

## 5. Run the server

```bash
npm run start:dev
```

- API: `http://localhost:3000`
- Swagger: `http://localhost:3000/api`
- Health: `http://localhost:3000/health`

## 6. Smoke test auth

**Register (admin example):**

```bash
curl -X POST http://localhost:3000/user/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@example.com\",\"password\":\"Secret123!\",\"role\":\"admin\",\"firstName\":\"Admin\",\"lastName\":\"User\"}"
```

**Login:**

```bash
curl -X POST http://localhost:3000/user/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@example.com\",\"password\":\"Secret123!\"}"
```

Use the returned `token` as `Authorization: Bearer <token>` for `/customers` routes.

## 7. Scripts reference

| Script | Purpose |
|--------|---------|
| `npm run start:dev` | Watch mode |
| `npm run build` | Production build |
| `npm run test` | Unit tests (runs lint first) |
| `npm run migrations:up` | Apply TypeORM migrations |
| `npm run migrations:revert` | Revert last migration |
| `npm run migrations:new -- src/db/migrations/Name` | Create empty migration file |
| `npm run db:seed` | Load demo users, customers, and pending transactions (`scripts/seed.ts`) |

## Documentation map

- Requirements: [project-requirements.md](./project-requirements.md)
- Structure: [architecture.md](./architecture.md)
- Endpoints: [api-reference.md](./api-reference.md)
- Gaps: [implementation-status.md](./implementation-status.md)

For the upstream starter kit feature list (cache, mail, trace IDs), see the root [README.md](../../README.md).
