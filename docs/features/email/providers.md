# Email providers

**Status:** implemented  
**Group:** email

## Purpose

Send transactional email through a configurable provider.

## Code

| Layer | Path |
| --- | --- |
| Env helper | [`src/server/email/service.ts`](../../../src/server/email/service.ts) |
| Factory | [`src/server/email/infrastructure/factory.ts`](../../../src/server/email/infrastructure/factory.ts) |
| Types | [`src/server/email/domain/types.ts`](../../../src/server/email/domain/types.ts) |
| Base adapter | [`adapters/base.ts`](../../../src/server/email/infrastructure/adapters/base.ts) |
| Resend | [`adapters/resend.ts`](../../../src/server/email/infrastructure/adapters/resend.ts) |
| Mailgun | [`adapters/mailgun.ts`](../../../src/server/email/infrastructure/adapters/mailgun.ts) |
| Unosend | [`adapters/unosend.ts`](../../../src/server/email/infrastructure/adapters/unosend.ts) |
| Local env example | [`apps/api/.dev.vars.example`](../../../apps/api/.dev.vars.example) |
| Tests | [`apps/api/tests/features/email/`](../../../apps/api/tests/features/email/) |

## Behavior

- `EMAIL_PROVIDER` defaults to `resend`
- Missing keys throw at service construction
- Default from: `KH Hub <noreply@khhub.app>`
- Callers: Better Auth (verify, reset) and user deletion

## Gaps

- No HTTP health check for the provider
- Auth and user-delete fail entirely if email env is incomplete
- `sendSimpleEmail` is tested but unused in app flows
