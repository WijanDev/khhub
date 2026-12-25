# Evidence — KH-55

- **Ticket:** KH-55
- **Use cases:** none (dependency and lockfile update chore)
- **Result:** pass
- **Date:** 2026-12-25

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/runtime.txt` | Implementation ran on Node 26.15.1 |
| `commands/npm-audit-before.json` | `main` after KH-46 reported 30 findings: 1 critical, 19 high, 10 moderate |
| `commands/npm-audit-after.json` | After the update and compatible `npm audit fix`, leftover findings are 9: 0 critical, 5 high, 4 moderate |
| `commands/npm-audit-after.txt` | Leftover findings are nested drizzle-kit esbuild and nested Miniflare Zod 3. `--force` would downgrade drizzle-kit |
| `commands/npm-ls.txt` | Installed majors: plugin 2.2.3, workers-types 5, Vitest 5.1.2, TypeScript 7.1.2, i18next 27, jsdom 31, Better Auth 1.7.32, Zod 4.6.7, Wrangler 4.177.0, Start 1.170.3 |
| `commands/npm-outdated.txt` | Direct dependencies are current after the update |
| `commands/npm-test.txt` | Full Vitest suite: 35 files, 456 tests passed |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after route-tree generation |
| `commands/npm-build.txt` | `vite build` with Cloudflare plugin 2 writes `.cloudflare/output` |
| `commands/cf-dry-run.txt` | `npx cf deploy --dry-run` reports D1/KV/R2 bindings and exits without deploying |
| `http/home.txt` | Local Start app on port 3000 returns HTML after the update |
| `http/signin.txt` | Sign-in page returns HTML after the Better Auth bump |
| `http/about.txt` | About page returns HTML after the update |
| `http/auth-session.txt` | Unauthenticated `GET /api/auth/get-session` returns 200 `null` after plugin 2 secrets and the `id_token` migration |
| `http/signin-unknown-user.txt` | `POST /api/auth/sign-in/email` against the migrated `.wrangler/state` D1 returns 401 `INVALID_EMAIL_OR_PASSWORD` |
| `screenshots/home.png` | Home page renders after the update |
| `screenshots/about.png` | About page renders after the update |
| `screenshots/signin.png` | Sign-in form renders after the Better Auth bump |
| `screenshots/signin-invalid.png` | Failed sign-in against migrated D1 shows Invalid credentials |
| `screenshots/signup.png` | Sign-up form renders after the Better Auth bump |
| `screenshots/get-session.png` | Unauthenticated session response body is `null` |

## Notes

- Node moved to Active LTS 26. Wrangler stayed on stable 4.x. There is no Wrangler LTS channel.
- Compatible `npm audit fix` ran without `--force`. Leftover audit is not required to be zero.
- No CI npm audit job was added. The existing report-only `Dependency audit` job remains. Dependabot stays off.
- KH-46 Start 1.170.3 and Router 1.172.1 were not rolled back.
- Plugin 2 uses `cloudflare.config.ts`. `wrangler.jsonc` stays for D1 migrations. Local `.dev.vars` secrets are declared with `bindings.secret()`. `vite.config.ts` sets `persistState` to `.wrangler/state` so the Worker and `npm run db:migrate` share one local D1.
- Better Auth 1.7 schema validation needs `account.idToken`. Migration `0004_account_id_token.sql` adds that column.
- A Spanish/English hydration mismatch remains from the existing i18n detector. It was already noted on KH-46.
- Session cookies, `.dev.vars`, and secret values are not stored here.
