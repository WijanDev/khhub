# Email stack

## Tools

| Provider                 | Adapter                                                                         | Transport                                                |
| ------------------------ | ------------------------------------------------------------------------------- | -------------------------------------------------------- |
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
- Invitation send — [`invitations.ts`](../../src/server/invitations/invitations.ts)
- Account deletion notice — [`delete-user.use-case.ts`](../../src/server/users/application/use-cases/delete-user.use-case.ts)

The `EMAIL` binding is declared in [`cloudflare.config.ts`](../../cloudflare.config.ts) (`bindings.sendEmail({ dev: { remote: true } })`) and [`wrangler.jsonc`](../../wrangler.jsonc) (`send_email` with `"remote": true`). A missing binding throws when the service is created, which also fails auth and user-delete setup.

No mail API key is required. Onboard `khhub.app` in the Cloudflare dashboard under Compute > Email Service > Email Sending. The from-address domain must belong to that onboarded domain.

Local `npm run dev` keeps the Worker on the machine. Plugin 2 loads `cloudflare.config.ts`, so development remote is enabled only on `EMAIL`. `DB` (D1), `CACHE` (KV), `STORAGE` (R2), and the cache stay on local `.wrangler/state` resources. Wrangler paths that load `wrangler.jsonc` use the same EMAIL-only remote setting.

Remote EMAIL sends real mail to real recipients. Use a test inbox. On the Workers Free plan, delivery reaches only verified destination addresses on the account.

Plugin 2 remote bindings need a `cf` session. Run `cf auth login`, or set `CLOUDFLARE_API_TOKEN`. A Wrangler login is not reused by `cf`. Without credentials, local start can fail with `Failed to start the remote proxy session`.

`npm test` and CI start the local app with remote bindings disabled, so browser tests keep the EMAIL simulator, do not send real mail, and do not need Cloudflare credentials. Unit tests continue to mock `EMAIL`.

Local config: [`.dev.vars.example`](../../.dev.vars.example). Production secrets stay unused while public hosting is parked.

Official API: [Email Sending Workers API](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/).

## Templates

[`src/server/email/application/templates.ts`](../../src/server/email/application/templates.ts):

| Template            | Used?                               |
| ------------------- | ----------------------------------- |
| `emailVerification` | Configured; public signup is closed |
| `invitation`        | Yes, on invitation send             |
| `passwordReset`     | Yes, forgot-password                |
| `accountDeleted`    | Yes, user delete                    |
| `welcome`           | Defined, never sent                 |

HTML escapes `name`, interpolated URLs, and template titles. Subjects and bodies use the recipient's saved language, with Spanish when none is saved.

See [../features/email/providers.md](../features/email/providers.md) and [../features/email/templates.md](../features/email/templates.md).
