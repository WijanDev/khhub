# Infrastructure and hosting

## Target platform

The running code is built for **Cloudflare**:

| Piece | Product | Config |
| --- | --- | --- |
| Start Worker | Workers | [`cloudflare.config.ts`](../../cloudflare.config.ts) for plugin 2 builds; [`wrangler.jsonc`](../../wrangler.jsonc) for Wrangler D1 migrations — Worker `khhub` |
| Database | D1 | `khhub-start-db`, local id `local-khhub-start-db` |
| Cache | KV | binding `CACHE`, local id `local-khhub-start-cache` |
| Files | R2 | bucket `khhub-start-storage` |
| Email | Cloudflare Email Sending | binding `EMAIL` (`send_email`, development remote) |

Intended public hosts mentioned in product copy:

- Web: `https://khhub.app`, `https://www.khhub.app`

Wrangler config does **not** declare custom domain routes. Public hosting and deploy stay parked.

## Local topology

```
localhost:3000   Start app (`npm run dev`); Worker stays local
.wrangler/state  local D1 (`khhub-start-db`) + KV (`CACHE`) + R2 (`khhub-start-storage`); plugin 2 `persistState` keeps this path
EMAIL            development remote only; Cloudflare Email Sending delivers real mail
.dev.vars        Start secrets (gitignored). Dashboard or Wrangler holds the same Worker secrets when hosting is enabled
```

`npm run db:migrate` applies root `migrations/` to local `khhub-start-db`. API-era local data stayed in the deleted tree’s persist path and is not copied into root `.wrangler/state`. A developer who needs a clean Start database runs the root migrate, or deletes root `.wrangler/state` and migrates again.

## Environment

Root Start template: [`.dev.vars.example`](../../.dev.vars.example).

Required for a working local auth loop:

- `AUTH_SECRET` (required on the Start Worker; at least 32 random characters, never the example placeholder)
- `EMAIL` send_email binding (no third-party mail API key)
- `WEB_APP_URL` (local `http://localhost:3000`)
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` when Google linking is enabled. Local redirect URI `http://localhost:3000/api/auth/callback/google`
- `APPLE_CLIENT_ID` and `APPLE_CLIENT_SECRET` when Apple linking is enabled. Apple return URLs require HTTPS and do not accept `http://localhost`
- `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in gitignored `.dev.vars` when creating the first local admin

Real local delivery also needs `cf auth login` or `CLOUDFLARE_API_TOKEN`, and the onboarded `khhub.app` sending domain. Remote is enabled only on `EMAIL`. D1, KV, R2, and the cache stay local. Remote EMAIL sends real mail. `npm test` and CI disable remote bindings.

## Deploy gaps

- Production D1, KV, and R2 ids are not configured
- No deploy scripts or GitHub deploy job. CI builds the Worker bundle with `npm run build` (`vp build`) and validates it with `cf deploy --dry-run`; that check does not deploy
- Live git flow is [`.agents/git-flow.md`](../../.agents/git-flow.md): PRs target `main`. Public hosting and deploy stay parked in [KH-25](https://linear.app/kingdom-hall-hub/issue/KH-25) until the local app is stable and secure
- Better Auth trusted origins omit `khhub.app` / `www.khhub.app`

## Observability

- `console.error` in route catch blocks
- SonarCloud on CI

There is no structured logging, metrics, or tracing product configured.
