# HTTP API architecture

## Style

- JSON REST over Hono for `apps/web`
- Root Start app home status, users, tenants, connections, and cache purge use `createServerFn` instead of Hono
- Root Start storage uses authenticated server routes under `/api/storage`
- The root Start app has no Hono client and does not call port 8787
- No `/api` prefix on Hono
- Better Auth owns `/auth/*` on the API and `/api/auth/*` on the root Start app
- Typed for first-party use via `hc<ApiType>` in `apps/web`
- Errors are small JSON objects (`error`, sometimes `details`)

Base URLs:

- Local: `http://localhost:8787`
- Production default: `https://api.khhub.app`

## Cross-cutting HTTP

| Concern | Implementation |
| --- | --- |
| Logging | Hono `logger()` |
| CORS | Allowlist + `credentials: true` + `X-Tenant-ID` |
| Validation | Zod middleware; 400 `{ error: "Validation failed", details }` |
| Authn/z | Better Auth on Hono `/auth` and Start `/api/auth`. Root server functions require an admin session. Root storage routes require a session. Mutating Start storage routes use `createCsrfMiddleware()`. Hono business routes stay unauthenticated |
| 404 | `{ error: "Not Found" }` |
| 500 | `{ error: "Internal Server Error" }` at app level; feature routers often return their own 500 message |

## Surface

### Health

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/health` | Public on Hono port 8787. The root Start app has no `/health` route |
| GET | `/hello` | Public on Hono. The root Start home card uses a public Start server function instead |

### Auth (Better Auth)

`ALL /auth/*` — sign-up, sign-in, sign-out, session, forget/reset password, verify email, and related Better Auth endpoints.

### Users

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/users` | Cached full user rows |
| GET | `/users/:id` | User plus tenants |
| PUT | `/users/:id` | name, image, role, banned |
| DELETE | `/users/:id` | Deletes user, sends email |
| POST | `/users/:id/tenants` | Add membership |
| PUT | `/users/:id/tenants/:tenantId` | Change membership role |
| DELETE | `/users/:id/tenants/:tenantId` | Remove membership |
| POST | `/users/cache/purge` | Registered **after** `GET /:id` |

### Tenants

| Method | Path |
| --- | --- |
| GET/POST | `/tenants` |
| GET/PUT/DELETE | `/tenants/:id` |
| GET/POST | `/tenants/:id/connections` |
| PUT/DELETE | `/tenants/:id/connections/:connectionId` |

Create/update bodies use snake_case (`db_type`, `connection_string`, `is_primary`). Responses use Drizzle camelCase.

### Storage

Hono, used by `apps/web`:

| Method | Path |
| --- | --- |
| POST/GET | `/storage/tenants/:tenantId/files` |
| GET | `/storage/files/info/*` |
| GET/DELETE | `/storage/files/*` |
| POST/GET/DELETE | `/storage/users/:userId/avatar` |

Root Start app, session required:

| Method | Path | Auth |
| --- | --- | --- |
| POST/GET | `/api/storage/tenants/:tenantId/files` | Admin |
| GET | `/api/storage/tenants/:tenantId/files/info/*` | Admin |
| GET/DELETE | `/api/storage/tenants/:tenantId/files/*` | Admin |
| GET | `/api/storage/users/:userId/avatar` | Signed-in, not banned |
| POST/DELETE | `/api/storage/users/:userId/avatar` | Owner or admin |

### Cache

| Method | Path |
| --- | --- |
| POST | `/cache/purge` |
| POST | `/cache/purge/:type` (`users` \| `tenants` \| `sessions`) |

## RPC typing

The web app imports `ApiType` from `@khhub/api`. That works because the API package exports TypeScript source. Chained Hono route definitions are required for inference; routers that break the chain weaken the client types.

## Versioning

There is no `/v1` prefix and no API version header. Compatibility is “same monorepo, deploy together”.
