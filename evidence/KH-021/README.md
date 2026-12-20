# Evidence — KH-021

- **Ticket:** KH-021
- **Jira:** KH-5
- **Use cases:** UC-PLAT-001 (scaffold only; the use case is not implemented)
- **Result:** pass
- **Date:** 2026-12-20

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/scaffold-tests.txt` | Root scaffold acceptance tests: 8 passed, including root Start toolchain declarations |
| `commands/npm-test.txt` | Existing suites plus scaffold tests: 50 files, 1003 tests passed |
| `commands/root-files.txt` | Root `package.json` declares the Start Worker packages; `vite.config.ts`, `wrangler.jsonc`, and `src/routes/__root.tsx` exist; Worker Wrangler target |
| `commands/build-start.txt` | `npm run build:start` builds the root Worker |
| `commands/old-apps-start.txt` | `npm run dev` remains `turbo run dev`; old web, API, and root scaffold all returned HTTP 200 |
| `http/root-start.txt` | Root Start scaffold on `http://localhost:3000/` serves the placeholder document |
| `http/old-web.txt` | Current `apps/web` still serves `http://localhost:5173/` |
| `http/old-api.txt` | Current `apps/api` still serves `http://localhost:8787/health` |

## Notes

- Jira KH-5 is named here only. Product docs stay free of the Jira key.
- `src/routeTree.gen.ts` is generated on first Start run and stays gitignored.
- No browser tool was available in this environment. HTTP captures are the local proof that the three apps respond.
- Evidence stays under `evidence/KH-021/` until local ids are remapped.
