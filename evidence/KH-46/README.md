# Evidence — KH-46

- **Ticket:** KH-46
- **Use cases:** none (toolchain upgrade chore)
- **Result:** pass
- **Date:** 2026-12-24

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-ls.txt` | Installed Start 1.170.3, Router 1.172.1, Vite 8.4.6, Node 24 |
| `commands/kh46-and-csrf-tests.txt` | KH-46 scaffold tests and existing CSRF storage-route tests pass |
| `commands/npm-test.txt` | Full Vitest suite: 34 files, 450 tests passed |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after route-tree generation |
| `commands/vite-build.txt` | `vite build` on Vite 8 produces the Cloudflare Worker bundle |
| `commands/wrangler-dry-run.txt` | Wrangler dry-run uses redirected `dist/server/wrangler.json` and does not deploy |
| `http/csrf-same-origin-allowed.txt` | Admin same-origin mutation returns 201 |
| `http/csrf-cross-origin-denied.txt` | Admin cross-origin mutation returns 403 Forbidden |
| `http/home.txt` | Local Start app on port 3000 returns HTML |
| `screenshots/home.png` | Home page renders after the upgrade |
| `screenshots/about.png` | About page renders after the upgrade |
| `screenshots/signin.png` | Sign-in page renders after the upgrade |
| `screenshots/after-signin.png` | Admin sign-in reaches the dashboard |

## Notes

- Latest stable at implementation time: `@tanstack/react-start` 1.170.3 and `@tanstack/react-router` 1.172.1. These are later than the 1.170.1 / 1.171.0 versions frozen in the ticket on 2026-12-21.
- Vite+ was not adopted. Public hosting was not started. Dependabot was not enabled.
- Session cookies, `.dev.vars`, and secret values are not stored here.
- Browser check with an English locale reported a hydration mismatch because the server defaults to Spanish and the client language detector can switch after load. The same i18n detector is already on `origin/main`. Pages remained usable.
