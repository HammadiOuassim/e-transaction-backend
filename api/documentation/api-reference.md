# API Reference

Base URL (local): `http://localhost:3000`  
Swagger UI: `http://localhost:3000/api`  
Auth header for protected routes: `Authorization: Bearer <token>`

---

## Authentication (`/user`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/user/register` | Public | Create user; returns `id` + `token` |
| `POST` | `/user/login` | Public | Returns JWT `token` |
| `GET` | `/user` | JWT | List users (cached) |

### Register body (`CreateUserDto`)

```json
{
  "firstName": "Jane",
  "lastName": "Admin",
  "email": "jane@example.com",
  "password": "SecretPassword123!",
  "role": "admin"
}
```

`role` is optional; defaults to `operator` in the database.

### Login body (`LoginDto`)

```json
{
  "email": "jane@example.com",
  "password": "SecretPassword123!"
}
```

### JWT payload (`JwtUser`)

After validation, `req.user` includes: `id`, `email`, `role`, `firstName`, `lastName`.

---

## Customers (`/customers`)

All routes below use `JwtAuthGuard` + `RolesGuard`.

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| `GET` | `/customers` | admin, operator | Paginated list + search |
| `POST` | `/customers` | admin, operator | Create customer |
| `GET` | `/customers/:id` | admin, operator | Get one |
| `PATCH` | `/customers/:id` | admin, operator | Update profile/status |
| `DELETE` | `/customers/:id` | **admin only** | Soft delete |
| `GET` | `/customers/:id/logs` | admin, operator | Audit logs for customer |
| `POST` | `/customers/:id/transactions` | admin, operator | Create **pending** transaction |
| `PATCH` | `/customers/:id/transactions/:transactionId/approve` | **admin only** | Approve and credit wallet |

### List query (`QueryCustomersDto`)

| Query | Description |
|-------|-------------|
| `page` | Page number (default 1) |
| `limit` | Page size (default 10) |
| `q` | Search term (email, phone, first/last name, case-insensitive) |

### Create customer (`CreateCustomerDto`)

Fields: `firstName`, `lastName`, `email`, `phone`, optional `status` (`active` \| `suspended`).

### Create transaction (`CreateCustomerTransactionDto`)

```json
{
  "amount": 100.5
}
```

**Planned (per requirements, not all implemented):** `reference`, `type` (`deposit` \| `withdrawal`).

### Approve transaction

- Admin only.
- Uses DB transaction + `pessimistic_write` lock on the transaction row.
- Currently increments `wallet_balance` by `amount` (deposit-style only).

**Planned:** `PATCH .../reject`, withdrawal balance checks, type-aware wallet updates.

---

## Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | Public | Liveness; checks DB and Redis |

---

## Role matrix (implemented routes)

| Action | Admin | Operator |
|--------|:-----:|:--------:|
| Create customer | ✅ | ✅ |
| Approve transaction | ✅ | ❌ |
| View customer logs | ✅ | ✅ |
| Delete customer | ✅ | ❌ |

---

## Audit actions (current strings)

Written by `CustomerService.writeAudit`:

| Action | When |
|--------|------|
| `CUSTOMER_CREATED` | After create |
| `CUSTOMER_UPDATED` | After patch |
| `CUSTOMER_SOFT_DELETED` | After soft delete |
| `TRANSACTION_CREATED` | After pending tx create |
| `TRANSACTION_APPROVED` | After approve |

**Not yet logged:** login, transaction rejection (endpoint missing).

---

## HTTP status conventions (expected)

| Situation | Status |
|-----------|--------|
| Validation error | `400` |
| Unauthorized | `401` |
| Forbidden (role) | `403` |
| Not found | `404` |
| Conflict (duplicate email) | `409` |
| Success create | `201` |
| Success read/update | `200` |

Global exception filter is **recommended** but not registered yet; services/controllers throw Nest built-ins (`ConflictException`, `NotFoundException`, etc.).

---

## Migrations

```bash
cd api
npm run migrations:up    # apply
npm run migrations:revert
```

Key migrations:

- `1636917857168-Users.ts` — users table
- `1747315200000-UserRole.ts` — `role` enum on users
- `1747320000000-CustomerDomain.ts` — customers, transactions, audit logs
