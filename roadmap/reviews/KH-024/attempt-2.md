# Review — KH-024 attempt 2

- **Ticket:** KH-024
- **Jira:** KH-8
- **Plan:** `roadmap/plans/KH-024.md`
- **Reviewer:** new agent for this attempt
- **Result:** pass
- **Date:** 2026-12-20

## Checked

- Plan `roadmap/plans/KH-024.md`, Jira KH-8 contract, and local ticket `roadmap/in-progress/KH-024-file-based-routing.md`
- Diff vs `origin/main` (`33c261f`) on `cursor/kh-024-file-based-routing-43fe`, including the attempt-1 follow-up commit
- Attempt-1 findings in `roadmap/reviews/KH-024/attempt-1.md`
- Confirmed acceptance criteria and practices, including thin adapters, no-slash list URLs, unchanged `apps/web`, CORS/`trustedOrigins` for `http://localhost:3000`, `WEB_APP_URL` remaining 5173, gitignored `routeTree.gen.ts`, and the dropped root session `console.log`
- `tests/routes/` plus independent `npm test`
- Evidence under `evidence/KH-024/`
- Live apps: `http://localhost:3000/`, `/about`, `/auth/*`, anonymous `/app`, signed-in `/app` → `/app/dashboard`, `/app/users`, `/app/tenants`, `/app/settings`, trailing-slash normalization, unknown URL, `http://localhost:5173/`, and `http://localhost:8787/health`
- Docs under `docs/` and in-progress roadmap state
- Secrets, Hono boundary, UX-only session guards, no same-origin auth or server functions
- Known copied KH-015 gap: a full document request to `/auth/signin` while signed in still shows the form on both the root app and `apps/web`; client-side navigation redirects on the root app

## Findings

- None

## Attempt-1 findings

1. **Fixed.** `docs/features/auth/session.md` and `docs/stack/infra.md` now say the leftover session log remains on `apps/web` and was dropped on the root copy. Root `src/features/app/presentation/layout.tsx` has no session `console.log`. `apps/web/src/features/app/presentation/layout.tsx` still logs the session.
2. **Fixed.** `docs/features/app/navigation.md` now names the root copies for Sidebar, Nav links, User chip, Sign out, Root header, and Sidebar state, matching the other feature docs updated in this ticket.

## Acceptance criteria

- Root `src/routes` contains the confirmed thin file-route tree, including leaf `app.users.tsx`, `app.tenants.tsx`, and `app.settings.tsx`. `src/router.tsx` still loads `routeTree.gen.ts`. The generated tree is gitignored and was not committed.
- Inspected route files are thin adapters: they name the URL, wire a loader, `beforeLoad`, or `validateSearch` when needed, and render a feature component. Page markup, forms, and Query hooks live in `src/features` or `src/shared`. `__root.tsx` renders shared `RootChrome`.
- Root `src/features` contains the copied public, auth, app, users, tenants, and settings pages and layouts as components, with `createRoute` removed.
- Independent live checks: `/`, `/about`, `/auth/signin`, `/auth/signup`, `/auth/forgot-password`, `/auth/reset-password`, and `/auth/verify-email` render with the public or auth layouts. Reset-password and verify-email fill missing search params, matching the copied validators.
- Independent live checks: anonymous `/app`, `/app/dashboard`, `/app/users`, `/app/tenants`, and `/app/settings` redirect to `/auth/signin`.
- Independent browser check: after sign-in, client-side navigation to `/auth/signin` redirects to `/app/dashboard` on the root app. A full document request to `/auth/signin` while signed in still shows the form. That matches the copied KH-015 gap and is not worse than `apps/web`.
- Independent live checks: signed-in `/app` redirects to `/app/dashboard`. Signed-in `/app/dashboard`, `/app/users`, `/app/tenants`, and `/app/settings` render the app layout and those pages. The three list URLs stay without a trailing slash; `/app/users/`, `/app/tenants/`, and `/app/settings/` normalize to the no-slash URLs.
- Independent live checks: `apps/web` on 5173 and `apps/api` on 8787 still start. `apps/web` is unchanged in the diff and still uses code-based routing (`routeFileIgnorePattern: '.+'`).
- Independent `npm test` passed: 56 files, 1044 tests.
- Diff adds no `createServerFn`, Start server route, Hono route, or public deploy script. Root `wrangler.jsonc` still has no D1/KV/R2 bindings. Auth client still calls the API origin. CORS and Better Auth `trustedOrigins` include `http://localhost:3000`. `WEB_APP_URL` stays `http://localhost:5173`. `apps/api` Better Auth config re-exports root `src/server/auth`.
- Local KH-024 stays `in-progress`. Jira KH-8 stays Por hacer. `docs/` has no Jira key. UC-PLAT-001 is still not marked implemented.
- No new scope issues appeared after the attempt-1 docs fix. The follow-up commit only corrected the three named docs and one evidence README note.

## Evidence notes

- Inspected `evidence/KH-024/README.md`, command captures, HTTP transcripts, and screenshots for routing tests, `npm test`, root files, old-app start, root Start, signed-in routes, and old web/API.
- Re-ran the full `npm test` suite. It passed: 56 files, 1044 tests.
- Re-checked live ports 3000, 5173, and 8787 after the test run. Those servers were left running.
- Independent signed-in proof used a local session created for this review. Session cookies were not written into the repo or this review.
- `evidence/KH-024/screenshots/signin.png` and `evidence/KH-024/screenshots/anon-app-redirect.png` are the same image. The HTTP transcript still records the anonymous `/app` 307 to `/auth/signin`.
- `tests/routes/pages.test.tsx` renders home, about, public layout, auth layout, and sign-in. Dashboard, users, tenants, and settings rendering is proved by the independent browser pass rather than those component tests.
- `tests/routes/guards.test.ts` covers the copied loaders. Live HTTP and browser checks cover the mounted redirects.
- Some feature-doc helper rows still name `apps/web` clients, query hooks, or locale files. Those `apps/web` files remain the live product UI until cutover, and the primary page, layout, and route rows already name the root copies. This review does not treat those remaining helper-path rows as a KH-024 fail.
- Root and `apps/web` can both hydrate with a language mismatch when the browser locale differs from the SSR language. `docs/features/i18n/languages.md` already records that SSR cannot read `localStorage`. This review does not treat that copied i18n gap as a KH-024 fail.
- `evidence/KH-024/` stores no session cookies, `.dev.vars`, or raw browser dumps.
- No same-origin auth, server functions, or Hono removal landed in this ticket.
