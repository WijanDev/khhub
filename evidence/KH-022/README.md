# Evidence — KH-022

- **Ticket:** KH-022
- **Jira:** KH-6
- **Use cases:** UC-PLAT-001 (flatten only; the use case is not implemented)
- **Result:** pass
- **Date:** 2026-12-20

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/flatten-tests.txt` | Root flatten acceptance tests: 9 passed |
| `commands/npm-test.txt` | Existing suites plus flatten tests: 51 files, 1012 tests passed |
| `commands/root-files.txt` | Root `src/shared` files exist; `packages/shared` is a re-export shim; users router uses `UpdateUserSchema` |
| `commands/old-apps-start.txt` | `npm run dev` remains `turbo run dev`; old web, API, and root scaffold still start |
| `http/root-start.txt` | Root Start scaffold on `http://localhost:3000/` still serves the placeholder document |
| `http/old-web.txt` | Current `apps/web` still serves `http://localhost:5173/` |
| `http/old-api.txt` | Current `apps/api` still serves `http://localhost:8787/health` |
| `http/user-update-schema.txt` | Shared `UpdateUserSchema` accepts `image` / `role` / `banned` and no longer treats `avatar_url` as the update contract |

## Notes

- Jira KH-6 is named here only. Product docs stay free of the Jira key.
- Evidence stays under `evidence/KH-022/` until local ids are remapped.
- KH-010 field alignment landed with this flatten. Date-field string versus integer drift remains.
