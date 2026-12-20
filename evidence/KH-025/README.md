# Evidence — KH-025

- **Ticket:** KH-025
- **Jira:** KH-9
- **Use cases:** UC-AUTH-001, UC-AUTH-002, UC-AUTH-003, UC-AUTH-004, UC-AUTH-005, UC-AUTH-006, UC-APP-001; UC-PLAT-001 status note only
- **Result:** pass
- **Date:** 2026-12-20

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/root-tests.txt` | Root KH-025 and routing tests: 61 passed |
| `commands/npm-test.txt` | Existing suites plus KH-025 tests: 57 files, 1056 tests passed |
| `commands/root-files.txt` | Auth server route exists; root D1 is bound; `apps/web` still uses `/auth`; Hono still mounts `/auth` |
| `commands/old-apps-start.txt` | API, `apps/web`, and the root Start app still start |
| `http/root-auth-loop.txt` | Sign-up, verify, sign-in, session, reset, and sign-out succeed on `http://localhost:3000/api/auth` |
| `http/redirects.txt` | Anonymous `/app` redirects to `/auth/signin`; signed-in `/auth/signin` redirects to `/app/dashboard` |
| `screenshots/signin.png` | Root sign-in page |
| `screenshots/anon-app-redirect.png` | Anonymous `/app` ends on sign-in |
| `screenshots/signed-in-dashboard.png` | Signed-in dashboard after same-origin sign-in |
| `screenshots/signin-while-authed.png` | Signed-in `/auth/signin` redirects to the dashboard |
| `screenshots/after-signout.png` | Sign-out returns to the public home page |
| `screenshots/old-web-home.png` | Current `apps/web` still serves `http://localhost:5173/` |
| `screenshots/old-web-signin.png` | Current `apps/web` sign-in page still loads |

## Notes

- Jira KH-9 is named here only. Product docs stay free of the Jira key.
- Evidence stays under `evidence/KH-025/` until local ids are remapped.
- Session cookies, `.dev.vars`, and secret values are not stored in this folder.
- Browser checks confirmed Start auth calls go to `localhost:3000/api/auth`. The public home page still calls Hono `/hello`. `apps/web` still reads the API session on port 8787.
- A user created on the Start local D1 does not appear in the API local D1.
