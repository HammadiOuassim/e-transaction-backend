# Architecture

## Repository layout

```
nestjs-starter-kit/
├── .docker-node-api/          # Docker Compose: Postgres, Redis, MailHog
├── .github/                   # CI workflows
├── api/                       # NestJS backend (this assignment’s server)
│   ├── documentation/         # Assignment & project docs (this folder)
│   ├── src/
│   ├── test/
│   ├── type-orm.config.ts
│   ├── package.json
│   └── .env.example
└── README.md                  # Upstream starter-kit guide
```

There is **no `frontend/` package yet**; the assignment still requires a React app to be added (sibling folder or separate repo).

---

## Backend module map

```
api/src/
├── main.ts                    # Bootstrap: ValidationPipe, Swagger, helmet
├── app.module.ts              # Root imports + AsyncStorage middleware
├── polyfill.ts
│
├── user/                      # Auth & users
│   ├── user.controller.ts     # POST register, login; GET users (JWT)
│   ├── user.module.ts
│   ├── dto/
│   ├── entities/              # UserEntity, UserRole enum
│   ├── guards/jwt-auth/
│   └── services/
│       ├── auth/              # register, login
│       ├── user/
│       ├── password/
│       └── jwt/
│
├── customer/                  # Customers, transactions, per-customer audit
│   ├── customer.controller.ts
│   ├── customer.module.ts
│   ├── dto/
│   ├── entities/
│   └── services/customer.service.ts
│
├── common/                    # Shared cross-cutting
│   ├── decorators/            # @Roles(), @CurrentUser()
│   └── guards/roles.guard.ts
│
├── db/
│   ├── db.module.ts           # TypeORM connection
│   └── migrations/
│
├── global/                    # Mail, async context middleware
├── logger/                    # Pino logger + RequestLoggerInterceptor
├── health/                    # Terminus health (DB, cache)
├── app-cache/                 # Redis cache-manager
└── services/app-config/       # ENV → configuration factory
```

### Request flow (protected customer route)

```mermaid
sequenceDiagram
  participant Client
  participant Nest as NestJS
  participant JWT as JwtAuthGuard
  participant Roles as RolesGuard
  participant Ctrl as CustomerController
  participant Svc as CustomerService
  participant DB as PostgreSQL

  Client->>Nest: HTTP + Bearer JWT
  Nest->>JWT: Validate token
  JWT->>Nest: req.user (JwtUser)
  Nest->>Roles: Check @Roles()
  Roles->>Ctrl: Handler
  Ctrl->>Svc: Business logic
  Svc->>DB: TypeORM / raw SQL in transaction
  DB-->>Svc: Result
  Svc-->>Client: JSON response
```

---

## Database schema (current)

### `users`

From starter migration + `UserRole1747315200000`:

| Column | Notes |
|--------|--------|
| `id` | PK |
| `first_name`, `last_name`, `email` | Profile |
| `password` | bcrypt hash |
| `role` | `admin` \| `operator` (default `operator`) |
| `token` | Last issued JWT stored on user row |

### `customers` (`CustomerDomain1747320000000`)

| Column | Notes |
|--------|--------|
| `id` | PK |
| `first_name`, `last_name`, `email`, `phone` | Profile |
| `status` | `active` \| `suspended` |
| `wallet_balance` | `numeric(14,2)`, default 0 |
| `created_at`, `deleted_at` | Soft delete via `deleted_at` |
| Index | Unique email where `deleted_at IS NULL` |

### `customer_transactions`

| Column | Notes |
|--------|--------|
| `id` | PK |
| `customer_id` | FK → customers |
| `amount` | `numeric(14,2)` |
| `status` | `pending` \| `approved` \| `rejected` |
| `created_at`, `updated_at` | Timestamps |

**Assignment gaps:** `reference`, `type`, `created_by`, `approved_by` are not in the entity/migration yet.

### `customer_audit_logs`

| Column | Notes |
|--------|--------|
| `id` | PK |
| `customer_id` | FK → customers (logs are scoped to a customer) |
| `actor_user_id` | Nullable user id |
| `action` | string (e.g. `CUSTOMER_CREATED`) |
| `metadata` | `jsonb` |
| `created_at` | Timestamp |

**Assignment gap:** Spec asks for generic `entityType` / `entityId` and global events (e.g. login); current design is customer-centric.

---

## Cross-cutting concerns (starter kit)

| Concern | Location | Notes |
|---------|----------|--------|
| Config | `services/app-config/configuration.ts` | `DB_*`, `JWT_SECRET`, `REDIS_*`, mail |
| Validation | `main.ts` → `ValidationPipe` | whitelist + transform |
| Swagger | `main.ts` | `/api` |
| Security headers | `helmet` in `main.ts` | |
| Trace ID logging | `AsyncStorageMiddleware` + `AppLoggerService` | Per-request correlation |
| Request logging | `RequestLoggerInterceptor` | Exists; wire globally if required for assignment |
| Caching | `CacheInterceptor` on `GET /user` | Redis-backed |
| Health | `GET /health` | DB + Redis |

---

## Intended modular split (target)

As the assignment grows, prefer:

| Module | Responsibility |
|--------|----------------|
| `AuthModule` / `user` | Register, login, JWT strategy, user CRUD |
| `CustomerModule` | Customer CRUD, search, soft delete |
| `TransactionModule` | Create, approve, reject; wallet updates in DB transactions |
| `AuditModule` | Append-only audit log writes + read APIs |

Today, **transactions and audit** live inside `customer/` for speed of delivery; consider extracting when adding reject flow, reference uniqueness, and global login audits.

---

## Environment variables

See `api/.env.example`:

- `PORT`, `APP_ENV`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`
- `REDIS_*`, `LOG_LEVEL`, `MAIL_*`

---

## External dependencies (runtime)

| Service | Default (Docker) | Used for |
|---------|------------------|----------|
| PostgreSQL | `localhost:5432` | Primary data |
| Redis | `localhost:6379` | Cache |
| MailHog | `localhost:8025` UI | Dev email (optional) |

Docker Compose file: `.docker-node-api/docker-compose.yml`.
