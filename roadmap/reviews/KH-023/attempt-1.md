# Review — KH-023 attempt 1

- **Ticket:** KH-023
- **Jira:** KH-7
- **Plan:** `roadmap/plans/KH-023.md`
- **Reviewer:** new agent for this attempt
- **Result:** fail
- **Date:** 2026-12-20

## Checked

- Plan `roadmap/plans/KH-023.md`, Jira KH-7 contract, and local ticket `roadmap/in-progress/KH-023-port-server-domain.md`
- Diff vs `origin/main` (`8edbd7b`) on `cursor/kh-7-port-server-domain-a6b0`, including untracked `src/server/`, `tests/server/`, `roadmap/plans/KH-023.md`, and `evidence/KH-023/`
- Confirmed acceptance criteria and the ten confirmed practices
- `tests/server/port-server-domain.test.ts`, independent `npm test`, API `tsc --noEmit`, and root `tsc --noEmit`
- Evidence under `evidence/KH-023/`
- Live apps: `http://localhost:3000/`, `http://localhost:5173/`, `http://localhost:8787/health`, `/users`, `/tenants`, `/auth/get-session`, `/storage/tenants/tenant-001/files`, and `POST /cache/purge`
- Docs under `docs/` and in-progress roadmap state
- Secrets, Hono boundary, authorization, ticket stays in-progress
- Jira KH-7 remains Por hacer

## Findings

1. **`docs/architecture/multi-tenancy.md` points Hono `Variables.tenantId` at `src/server/env.ts`.** Confirmed practice 6 keeps Hono `Variables` out of the new `Env` module. `src/server/env.ts` exports `Env` and `AuthSession` only. `Variables` still lives in `apps/api/src/shared/domain/types.ts`. The previous link was `apps/api/src/shared/domain/types.ts`. Expected fix: point `Variables.tenantId` back at `apps/api/src/shared/domain/types.ts`, where that interface still lives.

2. **`roadmap/unify-tanstack-start.md` still links KH-023 at the deleted backlog path.** After this change the ticket lives at `roadmap/in-progress/KH-023-port-server-domain.md`, and `roadmap/backlog/KH-023-port-server-domain.md` is gone. Phase 3 still said the ticket link `./backlog/KH-023-port-server-domain.md`. Expected fix at the time: point that link at `roadmap/in-progress/KH-023-port-server-domain.md` while the ticket remained in progress. Those local ticket files are now retired.

3. **`docs/stack/monorepo.md` still describes the pre-port root TypeScript and package layout.** The plan lists this file as implicated. Root `tsconfig.json` now includes `@cloudflare/workers-types` and `src/**/*`, which covers `src/server`. Root `package.json` now declares `drizzle-orm`, `better-auth`, `resend`, `mailgun.js`, and `@cloudflare/workers-types`. The TypeScript layout sentence still says the root config covers the Start scaffold and `src/shared`. The root manifest sentence still lists only React, Vite, TanStack, Cloudflare Vite plugin, React plugin, and Wrangler. Expected fix: update those two sentences so they name `src/server` and the confirmed root server dependencies.

## Acceptance criteria

- Root `src/server` contains the Drizzle schema, `createDb`, use cases, repositories, email, KV, R2, `Env`, Better Auth config, and `TenantDbManager`. `apps/api` domain files are thin re-exports or factory wrappers.
- Root factories `getUsersUseCases`, `getTenantsUseCases`, `getStorageUseCases`, and `getCacheUseCases` take `env: Env`. `src/server` does not import `hono` or `cloudflare:workers`. Independent construction with a mock `Env` returned the same use-case classes the Hono wrappers construct.
- `getAuth` still takes `{ env, req.url }` and still uses the development `AUTH_SECRET` fallback. That matches the copied Better Auth config. It does not import Hono `Context`.
- Independent `src/server` inspection found no `hono`, `cloudflare:workers`, `process.env`, or `import.meta.env`.
- Independent live API checks: `/health`, `/users`, `/tenants`, `/auth/get-session`, and `/storage/tenants/tenant-001/files` returned 200. `POST /cache/purge` returned 200. Unused Hono auth middleware is still unmounted.
- Independent live checks: web `/` returned 200, API `/health` returned 200, root Start `/` returned the placeholder document. `npm run dev` remains `turbo run dev`.
- Independent `npm test` passed: 52 files, 1019 tests. Port tests passed: 7 tests. API and root typecheck passed.
- Diff adds no private server function, Start server route, Hono route, or public deploy script. Root `wrangler.jsonc` still has no D1/KV/R2 bindings. Root `package.json` has no `hono`.
- Docs and roadmap state are not clean: findings 1–3 remain.

## Evidence notes

- Inspected `evidence/KH-023/README.md`, command captures, and HTTP transcripts for port tests, `npm test`, root files, old-app start, root Start, old web, and old API.
- Re-ran port tests and the full `npm test` suite. Both passed.
- Re-checked live ports 3000, 5173, and 8787 after the test run. Those servers were left running.
- Independent live storage list and cache purge cover the storage and cache route criterion that the evidence HTTP folder did not capture.
- Evidence HTTP captures match the live users, tenants, health, and session responses from the implementer run. `GET /users` still returns an empty list on this local D1.
- `evidence/KH-023/commands/old-apps-start.txt` records a web router-generator `ENOENT` for `apps/web/src/routes` and a Start `Fetch API cannot load: /` line. Independent curls still returned 200 for ports 5173 and 3000.
- `docs/` has no Jira key. UC-PLAT-001 is still not marked implemented. Local KH-023 stays `in-progress`. Jira KH-7 stays Por hacer.
- No `.dev.vars`, secret values, or new Hono routes were added. Workspaces, Turbo, `apps/`, and `packages/` remain in place. `apps/api/.dev.vars` stays gitignored.
