# Email providers

**Status:** implemented  
**Group:** email

## Purpose

Send transactional email through Cloudflare Email Sending.

## Code

| Layer | Path |
| --- | --- |
| Env helper | [`src/server/email/service.ts`](../../../src/server/email/service.ts) |
| Factory | [`src/server/email/infrastructure/factory.ts`](../../../src/server/email/infrastructure/factory.ts) |
| Types | [`src/server/email/domain/types.ts`](../../../src/server/email/domain/types.ts) |
| Base adapter | [`adapters/base.ts`](../../../src/server/email/infrastructure/adapters/base.ts) |
| Cloudflare Email Sending | [`adapters/cloudflare.ts`](../../../src/server/email/infrastructure/adapters/cloudflare.ts) |
| Plugin 2 binding | [`cloudflare.config.ts`](../../../cloudflare.config.ts) (`EMAIL: bindings.sendEmail({ dev: { remote: true } })`) |
| Wrangler binding | [`wrangler.jsonc`](../../../wrangler.jsonc) (`send_email` name `EMAIL`, `"remote": true`) |
| Local env example | [`.dev.vars.example`](../../../.dev.vars.example) |
| Tests | [`tests/server/email/`](../../../tests/server/email/) |

## Behavior

- Cloudflare Email Sending is the only sender
- The Worker calls `env.EMAIL.send()` with `to`, `from`, `subject`, `html`, and optional `text`, `cc`, `bcc`, `replyTo`, and `headers`
- A missing `EMAIL` binding throws at service construction
- Default from: `KH Hub <noreply@khhub.app>`
- Callers: Better Auth (verify, reset), invitation send, and user deletion
- Domain onboarding is a Cloudflare dashboard step. No third-party mail API key is used
- Local `npm run dev` enables remote only on `EMAIL`, so Cloudflare Email Sending delivers real mail while D1, KV, R2, and the cache stay local
- Remote EMAIL needs `cf auth login` or `CLOUDFLARE_API_TOKEN`, and `khhub.app` must be onboarded for sending
- `npm test` and CI disable remote bindings so they do not send real mail or require Cloudflare credentials

## Gaps

- No HTTP health check for the provider
- Auth and user-delete fail entirely if the `EMAIL` binding is missing
- `sendSimpleEmail` is tested but unused in app flows
- Sending domain `khhub.app` must be onboarded before real delivery works
