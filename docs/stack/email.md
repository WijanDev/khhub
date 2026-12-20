# Email stack

## Tools

| Provider key | Adapter | Transport |
| --- | --- | --- |
| `resend` (default) | [`resend.ts`](../../apps/api/src/features/email/infrastructure/adapters/resend.ts) | Resend SDK `^6.6.0` |
| `mailgun` | [`mailgun.ts`](../../apps/api/src/features/email/infrastructure/adapters/mailgun.ts) | `mailgun.js` against `https://api.mailgun.net` |
| `unosend` | [`unosend.ts`](../../apps/api/src/features/email/infrastructure/adapters/unosend.ts) | `POST https://www.unosend.co/api/v1/emails` |

Shared interface: [`apps/api/src/features/email/domain/types.ts`](../../apps/api/src/features/email/domain/types.ts).  
Abstract helper: [`adapters/base.ts`](../../apps/api/src/features/email/infrastructure/adapters/base.ts).  
Factory: [`factory.ts`](../../apps/api/src/features/email/infrastructure/factory.ts).  
Env selection: [`service.ts`](../../apps/api/src/features/email/service.ts).

Default from-address: `KH Hub <noreply@khhub.app>`.

## How it is mounted

There are **no email HTTP routes**. Callers construct a service from Worker env:

- Better Auth verification and password reset — [`better-auth.ts`](../../apps/api/src/features/auth/infrastructure/better-auth.ts)
- Account deletion notice — [`delete-user.use-case.ts`](../../apps/api/src/features/users/application/use-cases/delete-user.use-case.ts)

`EMAIL_PROVIDER` selects the adapter. Missing keys throw when the service is created, which also fails auth and user-delete setup.

Local config: [`apps/api/.dev.vars.example`](../../apps/api/.dev.vars.example). Production: Wrangler secrets.

## Templates

[`apps/api/src/features/email/application/templates.ts`](../../apps/api/src/features/email/application/templates.ts):

| Template | Used? |
| --- | --- |
| `emailVerification` | Yes, on signup |
| `passwordReset` | Yes, forgot-password |
| `accountDeleted` | Yes, user delete |
| `welcome` | Defined, never sent |

HTML interpolates `name` and URLs without escaping.

See [../features/email/providers.md](../features/email/providers.md) and [../features/email/templates.md](../features/email/templates.md).
