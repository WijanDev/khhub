# Email stack

## Tools

| Provider | Adapter | Transport |
| --- | --- | --- |
| Cloudflare Email Sending | [`cloudflare.ts`](../../src/server/email/infrastructure/adapters/cloudflare.ts) | Worker `send_email` binding `EMAIL` (`env.EMAIL.send()`) |

Shared interface: [`src/server/email/domain/types.ts`](../../src/server/email/domain/types.ts).  
Abstract helper: [`adapters/base.ts`](../../src/server/email/infrastructure/adapters/base.ts).  
Factory: [`factory.ts`](../../src/server/email/infrastructure/factory.ts).  
Env helper: [`service.ts`](../../src/server/email/service.ts).

Default from-address: `KH Hub <noreply@khhub.app>`. The adapter maps that display-name form to the Workers `{ email, name }` object.

Cloudflare Email Sending is the only transactional mail sender. The Workers binding is the documented send path for this Worker app. REST API and SMTP exist for other runtimes and are unused here.

## How it is mounted

There are **no email HTTP routes**. Callers construct a service from Worker env:

- Better Auth verification and password reset — [`better-auth.ts`](../../src/server/auth/better-auth.ts)
- Account deletion notice — [`delete-user.use-case.ts`](../../src/server/users/application/use-cases/delete-user.use-case.ts)

The `EMAIL` binding is declared in [`cloudflare.config.ts`](../../cloudflare.config.ts) (`bindings.sendEmail()`) and [`wrangler.jsonc`](../../wrangler.jsonc) (`send_email`). A missing binding throws when the service is created, which also fails auth and user-delete setup.

No mail API key is required. Wijan must onboard the sending domain in the Cloudflare dashboard under Compute > Email Service > Email Sending. The from-address domain must belong to that onboarded domain. Local `wrangler` / Vite development simulates the binding unless `remote` is enabled on the binding.

Local config: [`.dev.vars.example`](../../.dev.vars.example). Production secrets stay unused while public hosting is parked.

Official API: [Email Sending Workers API](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/).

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
