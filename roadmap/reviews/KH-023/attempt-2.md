# Review — KH-023 attempt 2

- **Ticket:** KH-023
- **Jira:** KH-7
- **Plan:** `roadmap/plans/KH-023.md`
- **Reviewer:** new agent for this attempt
- **Result:** fail
- **Date:** 2026-12-20

## Checked

- Plan `roadmap/plans/KH-023.md`, Jira KH-7 contract, and local ticket `roadmap/in-progress/KH-023-port-server-domain.md`
- Diff vs `origin/main` (`8edbd7b`) on `cursor/kh-7-port-server-domain-a6b0`, including untracked `src/server/`, `tests/server/`, `roadmap/plans/KH-023.md`, `evidence/KH-023/`, and `roadmap/reviews/KH-023/attempt-1.md`
- Confirmed acceptance criteria and the ten confirmed practices
- Attempt-1 findings in `roadmap/reviews/KH-023/attempt-1.md`
- `tests/server/port-server-domain.test.ts`, independent `npm test`, API `tsc --noEmit`, and root `tsc --noEmit`
- Evidence under `evidence/KH-023/`
- Live apps: `http://localhost:3000/`, `http://localhost:5173/`, `http://localhost:8787/health`, `/users`, `/tenants`, `/auth/get-session`, `/storage/tenants/tenant-001/files`, and `POST /cache/purge`
- Docs under `docs/`, including `docs/architecture/multi-tenancy.md`, `docs/stack/monorepo.md`, and `docs/stack/back.md`
- In-progress roadmap state, including `roadmap/unify-tanstack-start.md`
- Secrets, Hono boundary, authorization, ticket stays in-progress
- Jira KH-7 remains Por hacer

## Findings

1. **`docs/stack/back.md` still lists the pre-port API path aliases.** The plan lists this file as implicated. `apps/api/tsconfig.json` and `apps/api/vitest.config.ts` now define `@server/*` → `../../src/server/*`, and API tests mock `@server/db`, `@server/cache`, `@server/email`, and `@server/storage`. The Path aliases section still says those aliases are defined in the API tsconfig and Vitest, then lists `@/*`, `@shared/*`, `@auth/*`, `@users/*`, `@tenants/*`, `@storage/*`, `@email/*`, `@cache/*`, and `@tests/*` with no `@server/*` row. Expected fix: add `@server/*` to that table, pointing at root `src/server`.

## Attempt-1 findings

- Finding 1 is fixed. `docs/architecture/multi-tenancy.md` points `Variables.tenantId` at `apps/api/src/shared/domain/types.ts`. That file still owns Hono `Variables`. `src/server/env.ts` exports `Env` and `AuthSession` only.
- Finding 2 is fixed. `roadmap/unify-tanstack-start.md` phase 3 links KH-023 at `./in-progress/KH-023-port-server-domain.md`.
- Finding 3 is fixed. `docs/stack/monorepo.md` names `src/server`, the confirmed root server dependencies, and the root TypeScript include of `src/server` plus `@cloudflare/workers-types`.

## Acceptance criteria

- Root `src/server` contains the Drizzle schema, `createDb`, use cases, repositories, email, KV, R2, `Env`, Better Auth config, and `TenantDbManager`. `apps/api` domain files are thin re-exports or factory wrappers.
- Root factories `getUsersUseCases`, `getTenantsUseCases`, `getStorageUseCases`, and `getCacheUseCases` take `env: Env`. `src/server` does not import `hono` or `cloudflare:workers`. Independent construction with a mock `Env` returned the same use-case classes the Hono wrappers construct.
- `getAuth` still takes `{ env, req.url }` and still uses the development `AUTH_SECRET` fallback. That matches the copied Better Auth config. It does not import Hono `Context`.
- Independent `src/server` inspection found no `hono`, `cloudflare:workers`, `process.env`, or `import.meta.env`. Secret reads happen from the passed `Env`.
- Independent live API checks: `/health`, `/users`, `/tenants`, `/auth/get-session`, and `/storage/tenants/tenant-001/files` returned 200. `POST /cache/purge` returned 200. Unused Hono auth middleware is still unmounted.
- Independent live checks: web `/` returned 200, API `/health` returned 200, root Start `/` returned the placeholder document. `npm run dev` remains `turbo run dev`.
- Independent `npm test` passed: 52 files, 1019 tests. Port tests passed: 7 tests. API and root typecheck passed.
- Diff adds no private server function, Start server route, Hono route, or public deploy script. Root `wrangler.jsonc` still has no D1/KV/R2 bindings. Root `package.json` has no `hono`. The Hono API still listens on 8787 through the re-export shims.
- Docs are not clean: finding 1 remains. Local KH-023 stays `in-progress`. Jira KH-7 stays Por hacer.

## Evidence notes

- Inspected `evidence/KH-023/README.md`, command captures, and HTTP transcripts for port tests, `npm test`, root files, old-app start, root Start, old web, and old API.
- Re-ran port tests and the full `npm test` suite. Both passed.
- Re-checked live ports 3000, 5173, and 8787 after the test run. Those servers were left running.
- Independent live storage list and cache purge cover the storage and cache route criterion that the evidence HTTP folder did not capture.
- Evidence HTTP captures match the live users, tenants, health, and session responses. `GET /users` still returns an empty list on this local D1.
- `evidence/KH-023/commands/old-apps-start.txt` records a web router-generator `ENOENT` for `apps/web/src/routes` and a Start `Fetch API cannot load: /` line. Independent curls still returned 200 for ports 5173 and 3000.
- `docs/` has no Jira key. UC-PLAT-001 is still not marked implemented.
- No `.dev.vars`, secret values, or new Hono routes were added. Workspaces, Turbo, `apps/`, and `packages/` remain in place. `apps/api/.dev.vars` stays gitignored.
