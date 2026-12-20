# Review — KH-025 attempt 1

- **Ticket:** KH-025
- **Jira:** KH-9
- **Plan:** `roadmap/plans/KH-025.md`
- **Reviewer:** new agent for this attempt
- **Result:** pass
- **Date:** 2026-12-20

## Checked

- Plan `roadmap/plans/KH-025.md`, Jira KH-9 contract, and local ticket `roadmap/in-progress/KH-025-same-origin-better-auth.md`
- Diff vs `origin/main` (`3202979`) on `cursor/kh-025-same-origin-better-auth-2378`
- Confirmed decisions: `/api/auth/$` with `basePath: '/api/auth'`; root-only auth client; `apps/web` stays on the API origin and `/auth`; separate local D1; D1 bound and KV/R2 unbound; Start-only KH-003 rules; required local `AUTH_SECRET`; root `WEB_APP_URL=http://localhost:3000`; `authClient` session reads; SSR cookie forwarding; `apps/web` and `apps/api` kept running
- `tests/auth/same-origin-better-auth.test.ts`, updated KH-021/KH-023/KH-024 assertions, and independent `npm test`
- Evidence under `evidence/KH-025/`
- Live apps: `http://localhost:3000/api/auth/*`, `/auth/signin`, anonymous `/app`, signed-in `/app` and `/auth/signin`, sign-out, `http://localhost:5173/`, `http://localhost:5173/auth/signin`, and `http://localhost:8787/health` plus Hono `/auth`
- Docs under `docs/` and in-progress roadmap state
- Secrets, Hono boundary, UX-only session guards, no `createServerFn`, no KV/R2 bind, no public deploy script
- Jira KH-9 remains Por hacer. Local KH-025 remains in-progress

## Findings

- None

## Acceptance criteria

- Root `src/routes/api/auth/$.ts` is a thin GET/POST handler that forwards `auth.handler(request)` at `/api/auth/$`. It has no page markup, forms, or Query logic. `/auth/$` is not mounted. `/auth/signin` and the other auth pages still occupy `/auth`.
- Independent HTTP and browser checks: sign-up, email verify, sign-in, session, password reset, and sign-out succeed on `http://localhost:3000/api/auth`. Browser sign-in called `http://localhost:3000/api/auth/sign-in/email` and `get-session`. No auth calls went to port 8787.
- Root `src/shared/infrastructure/lib/auth-client.ts` uses the Start origin and `basePath: '/api/auth'`. Live Start module source matches that. `apps/web` still uses `getApiBaseUrl()` and `basePath: '/auth'`.
- Independent live checks: anonymous `/app` and `/app/dashboard` redirect to `/auth/signin`.
- Independent live checks: a signed-in user opening `/auth/signin` is redirected to `/app/dashboard`, including a full document request after SSR cookie forwarding.
- `getStartAuth()` throws when `AUTH_SECRET` is missing or empty, in local and production. The Start factory does not use `development-secret-change-in-production`. Hono `getAuth()` still keeps that API fallback.
- Root `wrangler.jsonc` binds D1 `DB` with `migrations_dir` `apps/api/migrations`. KV and R2 stay unbound. Root persist state is `.wrangler/state`, separate from `apps/api/.wrangler/state`. A user created on the Start D1 did not appear in the API D1.
- Independent live checks: `apps/web` on 5173 and `apps/api` on 8787 still start. Hono still mounts `/auth`. Independent API sign-in and session on port 8787 still succeed. Diff vs `origin/main` does not change `apps/` or `packages/`.
- Independent `npm test` passed: 57 files, 1056 tests. Earlier “no server routes / no D1” assertions were updated for this ticket.
- Diff adds no users, tenants, cache, or storage server function, no `createServerFn`, no new Hono route, and no public deploy script. `src/server` still does not import `cloudflare:workers`. Session reads stay on `authClient`.
- Root `.dev.vars.example` is committed. `.dev.vars` is gitignored and was not committed. Root `WEB_APP_URL` is `http://localhost:3000`. API `WEB_APP_URL` stays `http://localhost:5173`. API CORS is unchanged.
- Local KH-025 stays `in-progress`. `docs/` has no Jira key. UC-PLAT-001 is still not marked implemented as a whole.

## Evidence notes

- Inspected `evidence/KH-025/README.md`, command captures, HTTP transcripts, and screenshots for root tests, `npm test`, root files, old-app start, the Start auth loop, redirects, signed-in dashboard, sign-out, and old web.
- Re-ran the full `npm test` suite. It passed: 57 files, 1056 tests.
- Re-checked live ports 3000, 5173, and 8787. Those servers were left running.
- Independent signed-in proof used a local session created for this review. Session cookies, `.dev.vars`, and secret values were not written into the repo or this review.
- `evidence/KH-025/http/root-auth-loop.txt` omits request URLs and records followed-redirect 200s for some signed-in page GETs. `evidence/KH-025/http/redirects.txt` and the independent live checks record the 307 guards.
- `evidence/KH-025/screenshots/signin.png`, `anon-app-redirect.png`, and `old-web-signin.png` show the same sign-in form. The HTTP transcripts and independent browser pass still prove the anonymous `/app` redirect.
- `tests/auth/same-origin-better-auth.test.ts` is mostly file and factory inspection. Runtime sign-in, session, reset, and sign-out are proved by evidence and the independent live pass.
- `tests/routes/guards.test.ts` asserts SSR header forwarding only when `import.meta.env.SSR` is true. The root auth loader source forwards `getRequestHeaders()`, and the independent full-document `/auth/signin` check redirected a signed-in user to `/app/dashboard`.
- `docs/stack/auth.md` still lists the `apps/web` guard files in the Route guards subsection. `docs/architecture/auth.md` and `docs/architecture/frontend.md` record the root loader and SSR cookie forwarding.
- `evidence/KH-025/` stores no session cookies, `.dev.vars`, or raw browser dumps.
- Users, tenants, and other JSON calls on the root app still go to the Hono API. That remains KH-026 scope.
