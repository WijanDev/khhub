# Evidence — KH-47

- **Ticket:** KH-47
- **Use cases:** none (CI Worker bundle chore)
- **Result:** pass
- **Date:** 2026-12-23

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 28 files, 414 tests passed, including `tests/scaffold/worker-bundle-ci.test.ts` |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after `scripts/generate-route-tree.mjs` |
| `commands/vite-build.txt` | `npm run build` (`vite build`) produces the Cloudflare Worker bundle under `dist/server/` |
| `commands/wrangler-dry-run.txt` | After that Vite build, `npx wrangler deploy --dry-run` uses redirected `dist/server/wrangler.json`, reports D1/KV/R2 bindings, and exits without deploying |
| `commands/wrangler-without-vite-build.txt` | Wrangler dry-run without the Vite build fails because `@tanstack/react-start/server-entry` is not a built entry |

## Notes

- No product use case. The proof is the CI workflow, the scaffold tests, the local Vite Worker build, and the Wrangler dry-run.
- CI job `Worker bundle` runs `npm run build`, then `npx wrangler deploy --dry-run`. It does not start a standalone Node server and it does not deploy.
- Required checks on `main` stay `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`. This ticket does not change GitHub admin settings.
- Lint stays on KH-27.
- Session cookies, `.dev.vars`, `.wrangler` state, and secret values are not stored here.
