# Email templates

**Status:** implemented; one unused template  
**Group:** email

## Purpose

Render branded HTML for account emails.

## Code

| Layer | Path |
| --- | --- |
| Templates | [`apps/api/src/features/email/application/templates.ts`](../../../apps/api/src/features/email/application/templates.ts) |
| Tests | [`apps/api/tests/features/email/templates.test.ts`](../../../apps/api/tests/features/email/templates.test.ts) |
| Call sites | [`better-auth.ts`](../../../apps/api/src/features/auth/infrastructure/better-auth.ts), [`delete-user.use-case.ts`](../../../apps/api/src/features/users/application/use-cases/delete-user.use-case.ts) |

## Templates

| Name | Trigger |
| --- | --- |
| `emailVerification` | Signup |
| `passwordReset` | Forgot password |
| `accountDeleted` | User delete |
| `welcome` | Never sent |

Layout is a dark branded HTML email. Subjects are English.

## Gaps

- User-controlled `name` is interpolated without HTML escaping
- No localization of email bodies (UI has es/en/ca)
- Welcome mail is dead code until signup sends it
