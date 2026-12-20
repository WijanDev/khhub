# Evidence — KH-023

- **Ticket:** KH-023
- **Jira:** KH-7
- **Use cases:** UC-PLAT-001 (server-domain port only; the use case is not implemented)
- **Result:** pass
- **Date:** 2026-12-20

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/port-tests.txt` | Root port acceptance tests: 7 passed |
| `commands/npm-test.txt` | Existing suites plus port tests: 52 files, 1019 tests passed |
| `commands/root-files.txt` | Root `src/server` files exist; factories take `Env`; no Hono imports under `src/server`; API wrappers pass `c.env`; root package has no `hono` |
| `commands/old-apps-start.txt` | `npm run dev` remains `turbo run dev`; old web, API, and root scaffold still start |
| `http/old-api.txt` | Current `apps/api` still serves health, users, tenants, and auth session on `http://localhost:8787` |
| `http/old-web.txt` | Current `apps/web` still serves `http://localhost:5173/` |
| `http/root-start.txt` | Root Start scaffold on `http://localhost:3000/` still serves the placeholder document |

## Notes

- Jira KH-7 is named here only. Product docs stay free of the Jira key.
- Evidence stays under `evidence/KH-023/` until local ids are remapped.
- Local API used a gitignored `apps/api/.dev.vars` copied from the example file. Secrets are not stored in this folder.
- `GET /users` returned an empty list because local D1 had no users after migrate. `GET /tenants` returned the seed tenants.
- Attempt 1 review failed on three docs/roadmap path issues. Attempt 2 review failed because `docs/stack/back.md` omitted the `@server/*` alias. Those files were updated, then tests and live starts were rechecked.
