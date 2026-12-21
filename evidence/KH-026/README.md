# Evidence — KH-026

- **Ticket:** KH-026
- **Jira:** KH-10
- **Use cases:** UC-USER-001, UC-USER-002, UC-TENANT-001; UC-PLAT-001 status note only
- **Result:** pass
- **Date:** 2026-12-21

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/root-tests.txt` | Root KH-026 server-function tests and existing root tests: 9 files, 80 tests passed |
| `commands/npm-test.txt` | Existing suites plus KH-026 tests: 58 files, 1075 tests passed |
| `commands/root-files.txt` | Server functions exist; root callers use them; KV `CACHE` is bound; R2 stays unbound; `apps/web` still uses the Hono client |
| `commands/old-apps-start.txt` | API, `apps/web`, and the root Start app still start |
| `http/list-users.txt` | Anonymous `listUsers` is Unauthorized; an admin session lists users on port 3000 |
| `http/list-tenants.txt` | An admin session lists Acme Corp and Stark Industries on port 3000 |
| `http/nonadmin-list-users.txt` | A signed-in non-admin `listUsers` call fails with `Forbidden: admin required` and returns no users |
| `http/banned-list-users.txt` | A banned admin `listUsers` call fails with `Forbidden: banned` and returns no users |
| `http/tenant-detail-redacted.txt` | Start tenant detail and connection list omit `connectionString`; anonymous tenant detail is Unauthorized |
| `http/d1-stores-connection-strings.txt` | Start local D1 still stores connection strings; values are omitted here |
| `http/purge-cache.txt` | Admin cache purge runs on port 3000 |
| `http/anon-app-users-redirect.txt` | Anonymous `/app/users` redirects to `/auth/signin` |
| `http/hono-still-open.txt` | Hono `/users` and `/tenants` still answer without auth; Hono tenant detail still includes `connectionString` (value redacted) |
| `screenshots/anon-users-redirect.png` | Anonymous `/app/users` ends on the Start sign-in page |
| `screenshots/admin-signin-dashboard.png` | Admin sign-in lands on the Start dashboard |
| `screenshots/admin-users.png` | Admin users page lists Start Admin and Start User |
| `screenshots/admin-users-after-purge.png` | Users list still loads after the purge button |
| `screenshots/admin-tenants.png` | Admin tenants page lists Acme Corp and Stark Industries |
| `screenshots/nonadmin-users-forbidden.png` | Non-admin `/app/users` shows `Forbidden: admin required` and no user rows |
| `screenshots/nonadmin-tenants-forbidden.png` | Non-admin `/app/tenants` returns no tenant data |
| `screenshots/old-web-home.png` | Current `apps/web` still serves `http://localhost:5173/` and still reads Hono `/hello` |

## Notes

- Jira KH-10 is named here only. Product docs stay free of the Jira key.
- Evidence stays under `evidence/KH-026/` until local ids are remapped.
- Session cookies, `.dev.vars`, connection-string values, and secret values are not stored in this folder.
- Browser checks confirmed Start users and tenants pages call same-origin `/_serverFn` on port 3000. They did not request users or tenants from port 8787. The public home page still calls Hono `/hello`. `apps/web` still uses the Hono client.
- Installed `@tanstack/react-start` 1.149.0 uses `.inputValidator()`. Latest public docs say `.validator()`, which this version does not provide. The implementation uses the installed API and does not upgrade Start.
- Membership and per-user access stay out of this ticket.
- Non-admin UI error pages are rough: users shows a bare error, tenants shows an empty shell. No user or tenant data is returned.
