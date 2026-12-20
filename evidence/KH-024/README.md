# Evidence — KH-024

- **Ticket:** KH-024
- **Jira:** KH-8
- **Use cases:** UC-APP-001 (`/app` redirect and no-slash list URLs on the root app); UC-PLAT-001 status note only
- **Result:** pass
- **Date:** 2026-12-20

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/root-tests.txt` | Root routing acceptance tests: 49 passed |
| `commands/npm-test.txt` | Existing suites plus routing tests: 56 files, 1044 tests passed |
| `commands/root-files.txt` | File listing of `src/routes` and `src/features`; `apps/web` still ignores route files |
| `commands/old-apps-start.txt` | `npm run dev` remains `turbo run dev`; API, `apps/web`, and root Start app still start |
| `http/root-start.txt` | Root Start app serves `/`, `/about`, `/auth/signin`; anonymous `/app` redirects to `/auth/signin`; unknown URL returns 404; CORS allows `http://localhost:3000` |
| `http/signed-in.txt` | Signed-in `/app` redirects to `/app/dashboard`; `/app/users`, `/app/tenants`, and `/app/settings` render with no trailing slash |
| `screenshots/home.png` | Root home page with public layout |
| `screenshots/signin.png` | Root sign-in page |
| `screenshots/anon-app-redirect.png` | Anonymous `/app` ends on sign-in |
| `screenshots/signed-in-dashboard.png` | Signed-in dashboard with app chrome |
| `screenshots/app-users.png` | Signed-in `/app/users` without a trailing slash |
| `screenshots/old-web-home.png` | Current `apps/web` still serves `http://localhost:5173/` |
| `screenshots/notfound.png` | Unknown root URL returns not found without crashing |

## Notes

- Jira KH-8 is named here only. Product docs stay free of the Jira key.
- Evidence stays under `evidence/KH-024/` until local ids are remapped.
- Session cookies are not stored in this folder.
- A full document request to `/auth/signin` while signed in still shows the form on both the root app and `apps/web`, because the auth loader does not forward SSR cookies. That gap stays KH-015. Client-side navigation to `/auth/signin` while signed in redirects to `/app/dashboard` on both apps.
- Browser checks confirmed `/app/users/`, `/app/tenants/`, and `/app/settings/` normalize to the no-slash URLs on the root app.
- `screenshots/anon-app-redirect.png` is the sign-in page after the anonymous `/app` redirect, so it looks the same as `screenshots/signin.png`. The HTTP transcript records the 307 to `/auth/signin`.
