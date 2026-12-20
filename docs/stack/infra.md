# Infrastructure and hosting

## Target platform

The running code is built for **Cloudflare**:

| Piece | Product | Config |
| --- | --- | --- |
| API | Workers | [`apps/api/wrangler.json`](../../apps/api/wrangler.json) — Worker `khhub-api` |
| Database | D1 | `khhub-db`, id placeholder `YOUR_DATABASE_ID` |
| Cache | KV | binding `CACHE`, id placeholder `YOUR_KV_NAMESPACE_ID` |
| Files | R2 | bucket `khhub-storage` |
| Web | Vite + TanStack Start + Cloudflare Vite plugin | [`apps/web/wrangler.json`](../../apps/web/wrangler.json) still looks like Pages |
| Root Start app | Vite + TanStack Start Worker | [`wrangler.jsonc`](../../wrangler.jsonc) — Worker `khhub`, no Pages output, no D1/KV/R2 yet |
| Email | External SaaS | Resend / Mailgun / Unosend |

Intended public hosts mentioned in code:

- Web: `https://khhub.app`, `https://www.khhub.app`, `https://khhub-web.pages.dev`
- API: `https://api.khhub.app`
- Mail: `KH Hub <noreply@khhub.app>`

Wrangler configs do **not** declare custom domain routes.

## Local topology

```
localhost:5173   web (Vite)
localhost:8787   api (wrangler dev)
localhost:3000   root Start app (`npm run dev:start`)
.wrangler/       local D1 + KV state
.dev.vars        API secrets (gitignored)
```

CORS allows `http://localhost:5173`, `5174`, `4173`, and `3000`.

## Environment

API local template: [`apps/api/.dev.vars.example`](../../apps/api/.dev.vars.example).

Required for a working local auth loop:

- `AUTH_SECRET`
- `EMAIL_PROVIDER` and the matching API key
- `WEB_APP_URL` (local: `http://localhost:5173`)

Web has no `.env` files. API base URL is inferred unless `VITE_API_URL` is set.

Production secrets are expected via `wrangler secret put` ([`apps/api/README.md`](../../apps/api/README.md)). `wrangler.json` `vars` currently set `ENVIRONMENT=production` while `WEB_APP_URL` is still `http://localhost:5173`.

## Deploy gaps

- D1 and KV IDs are placeholders
- No deploy scripts or GitHub deploy job
- Live git flow is [`.agents/git-flow.md`](../../.agents/git-flow.md): PRs target `main`. Public hosting and deploy stay parked in [KH-014](../../roadmap/backlog/KH-014-park-public-hosting.md) until the local app is stable and secure
- Web Wrangler `pages_build_output_dir: dist/client` vs TanStack Start / Cloudflare plugin output vs `package.json` `start` (`.output/server/index.mjs`)
- Web Wrangler `API_URL` is `https://khhub-api.your-subdomain.workers.dev`
- Better Auth trusted origins omit `khhub.app` / `www.khhub.app`
- No Docker, no Hetzner/Dokploy files in this tree (those belonged to an earlier Go plan)

## Observability

- Hono `logger()` middleware
- `console.error` in route catch blocks
- Better Auth 403 response bodies are logged in the auth router
- `apps/web` `appLoader` still `console.log`s the session; the root copy drops that log
- SonarCloud on CI

There is no structured logging, metrics, or tracing product configured.
