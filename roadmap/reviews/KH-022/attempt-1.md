# Review — KH-022 attempt 1

- **Ticket:** KH-022
- **Jira:** KH-6
- **Plan:** `roadmap/plans/KH-022.md`
- **Reviewer:** new agent for this attempt
- **Result:** pass
- **Date:** 2026-12-20

## Checked

- Plan `roadmap/plans/KH-022.md`, Jira KH-6 contract, and local ticket `roadmap/in-progress/KH-022-flatten-shared-schemas.md`
- Diff vs `origin/main` on `cursor/kh-6-flatten-schemas-8d32`
- Confirmed acceptance criteria and the eight confirmed practices
- `tests/shared/flatten-shared-schemas.test.ts`, package shared tests, independent `npm test`, shared package typecheck and tsup build, and root `tsc --noEmit`
- Evidence under `evidence/KH-022/`
- Live apps: `http://localhost:3000/`, `http://localhost:5173/`, `http://localhost:5173/auth/signin`, `http://localhost:8787/health`, `http://localhost:8787/tenants`, `http://localhost:8787/users`
- Live Better Auth sign-up payload and `GET /users/:id` parsed with `UserSchema`
- Live `PUT /users/:id` validation against the aligned `UpdateUserSchema`
- Docs under `docs/` and in-progress roadmap state
- Secrets, Hono, authorization boundary, ticket stays in-progress
- Jira KH-21 remains Por hacer; local KH-010 stays in backlog

## Findings

- None

## Acceptance criteria

- Root `src/shared` contains `types/`, `validation/index.ts`, and `index.ts` for the modules that previously lived in `packages/shared`.
- Root flatten tests and remaining package helper tests keep sign-in, sign-up, tenant, membership, and validation-helper behavior. Independent import of built `@khhub/shared` matched those results.
- `UserSchema` accepts `image`, `role`, and `banned`. A live Better Auth sign-up user and the matching `GET /users` row parsed successfully. The stale `avatarUrl` / `status` shape was rejected.
- `UpdateUserSchema` accepts `image`, `role`, and `banned`. Shape is `name`, `image`, `role`, `banned`. `avatar_url` and `status` are gone from the schema.
- The users Hono router imports `UpdateUserSchema` from `@khhub/shared` and no longer defines `UpdateUserApiSchema`. Live `PUT /users/:id` with an invalid `image` returned `validation.url.invalid`. Live `PUT` with aligned fields reached the not-found path instead of a validation failure.
- Current apps still start. Independent checks: web `/` and `/auth/signin` returned 200, API `/health` and `/tenants` returned 200, root Start `/` returned the placeholder document. `npm run dev` remains `turbo run dev`.
- Independent `npm test` passed: 51 files, 1012 tests. Flatten tests passed: 9 tests.
- Diff adds no private server function, Hono route, or deploy script. `src/` has no Hono import and no `createServerFn`.
- `@khhub/shared` source is a re-export shim of root `src/shared`. `npm run build -w @khhub/shared` succeeded and the built package exports the aligned schemas.
- Date fields on `UserSchema` remain strings. KH-010 / Jira KH-21 were not marked done.

## Evidence notes

- Inspected `evidence/KH-022/README.md`, command captures, and HTTP transcripts for root files, flatten tests, `npm test`, old-app start, root Start, old web, old API, and user-update schema parse.
- Re-ran flatten tests, the full `npm test` suite, shared typecheck, and the shared tsup build. All passed.
- Re-checked live ports 3000, 5173, and 8787 after the test run. Those servers were left running.
- Created one local sign-up user to parse a live Better Auth object. After a users-cache purge, `GET /users` returned that user and `UserSchema` accepted it.
- Evidence HTTP captures match the live responses from the implementer run. `evidence/KH-022/http/user-update-schema.txt` is a schema parse stored under `http/`; independent live PUT proof covers the router criterion.
- Flatten router coverage in `tests/shared/flatten-shared-schemas.test.ts` inspects source text. Existing `PUT /:id` API tests and the independent live PUT cover runtime validation.
- `docs/` has no Jira key. UC-PLAT-001 is still not marked implemented. Local KH-022 stays `in-progress`. KH-010 remains backlog with a note that field alignment landed here and date-field drift remains.
- No `.dev.vars`, secrets, or new Hono routes were added. Workspaces, Turbo, `apps/`, and `packages/` remain in place.
