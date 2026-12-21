# Email stack

## Tools

| Provider key | Adapter | Transport |
| --- | --- | --- |
| `resend` (default) | [`resend.ts`](../../src/server/email/infrastructure/adapters/resend.ts) | Resend SDK `^6.6.0` |
| `mailgun` | [`mailgun.ts`](../../src/server/email/infrastructure/adapters/mailgun.ts) | `mailgun.js` against `https://api.mailgun.net` |
| `unosend` | [`unosend.ts`](../../src/server/email/infrastructure/adapters/unosend.ts) | `POST https://www.unosend.co/api/v1/emails` |

Shared interface: [`src/server/email/domain/types.ts`](../../src/server/email/domain/types.ts).  
Abstract helper: [`adapters/base.ts`](../../src/server/email/infrastructure/adapters/base.ts).  
Factory: [`factory.ts`](../../src/server/email/infrastructure/factory.ts).  
Env selection: [`service.ts`](../../src/server/email/service.ts).

Default from-address: `KH Hub <noreply@khhub.app>`.

## How it is mounted

There are **no email HTTP routes**. Callers construct a service from Worker env:

- Better Auth verification and password reset — [`better-auth.ts`](../../src/server/auth/better-auth.ts)
- Account deletion notice — [`delete-user.use-case.ts`](../../src/server/users/application/use-cases/delete-user.use-case.ts)

`EMAIL_PROVIDER` selects the adapter. Missing keys throw when the service is created, which also fails auth and user-delete setup.

Local config: [`.dev.vars.example`](../../.dev.vars.example). Production secrets stay unused while public hosting is parked.

## Templates

[`src/server/email/application/templates.ts`](../../src/server/email/application/templates.ts):

| Template | Used? |
| --- | --- |
| `emailVerification` | Yes, on signup |
| `passwordReset` | Yes, forgot-password |
| `accountDeleted` | Yes, user delete |
| `welcome` | Defined, never sent |

HTML interpolates `name` and URLs without escaping.

See [../features/email/providers.md](../features/email/providers.md) and [../features/email/templates.md](../features/email/templates.md).
