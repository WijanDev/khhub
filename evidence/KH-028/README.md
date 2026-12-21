# Evidence — KH-028

- **Ticket:** KH-028
- **Jira:** KH-12
- **Use cases:** home stays feature documentation; UC-PLAT-001 status note only
- **Result:** pass
- **Date:** 2026-12-21

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/root-tests.txt` | Root KH-028 tests and existing root tests: 11 files, 105 tests passed |
| `commands/npm-test.txt` | Existing suites plus KH-028 tests: 60 files, 1100 tests passed |
| `commands/root-files.txt` | Root `api-client.ts` is gone; root `src/` has no Hono client imports; root `hono` and `@khhub/api` are absent; `@khhub/shared` remains; `apps/web` still has the Hono client; Hono still mounts `/hello`, `/users`, `/tenants`, `/cache`, `/auth`, and `/storage` |
| `commands/old-apps-start.txt` | API, `apps/web`, and the root Start app still start. Root home shows `Hello from KH Hub!`. `apps/web` home still shows `Hello from Hono API!`. Start `/health` is 404 |
| `http/start-home.txt` | Root `/` on port 3000 returns the Start hello message and does not mention `localhost:8787` |
| `http/web-home.txt` | `apps/web` `/` on port 5173 still shows the Hono hello message |
| `http/anon-storage-denied.txt` | Anonymous Start storage list returns 401 and no file metadata |
| `http/anon-users-redirect.txt` | Anonymous `/app/users` on port 3000 redirects to `/auth/signin` |
| `http/hono-still-open.txt` | Hono `/hello` and `/storage` still answer without auth |
| `screenshots/start-home.png` | Root home status card on port 3000 shows `Hello from KH Hub!` |
| `screenshots/old-web-home.png` | `apps/web` home status card on port 5173 still shows `Hello from Hono API!` |
| `screenshots/anon-users-redirect.png` | Signed-out `/app/users` on port 3000 lands on the sign-in page |

## Notes

- Jira KH-12 is named here only. Product docs stay free of the Jira key.
- Evidence stays under `evidence/KH-028/` until local ids are remapped.
- Session cookies, `.dev.vars`, and secret values are not stored in this folder.
- TanStack Start stays at 1.168.0.
- Membership, storage UI, and admin UI stay out of this ticket.
