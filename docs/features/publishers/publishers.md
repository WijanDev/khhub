# Publishers

**Status:** implemented  
**Group:** publishers  
**Use cases:** [UC-PUBLISHER-001](../../use-cases/publishers/UC-PUBLISHER-001-list-and-maintain-publishers.md), [UC-PUBLISHER-002](../../use-cases/publishers/UC-PUBLISHER-002-link-a-login-to-a-publisher.md)

## Purpose

Keep one congregation's publisher records. A publisher may have no login. A same-congregation login can be linked or unlinked. Hard delete is not offered.

## Code

| Layer | Path |
| --- | --- |
| Domain | [`src/server/publishers/publishers.ts`](../../../src/server/publishers/publishers.ts) |
| Server functions | [`src/functions/publishers.ts`](../../../src/functions/publishers.ts) |
| Session check | [`src/functions/publishers-auth.ts`](../../../src/functions/publishers-auth.ts) |
| Page | [`src/features/publishers/presentation/pages/publishers.tsx`](../../../src/features/publishers/presentation/pages/publishers.tsx) |
| Route | [`src/routes/app.publishers.tsx`](../../../src/routes/app.publishers.tsx) |
| Table | [`publishers`](../../../src/server/db/schema.ts) |
| Tests | [`tests/publishers/publishers.test.ts`](../../../tests/publishers/publishers.test.ts), [`tests/functions/publishers-authz.test.ts`](../../../tests/functions/publishers-authz.test.ts), [`tests/routes/publishers-pages.test.tsx`](../../../tests/routes/publishers-pages.test.tsx), [`tests/browser/publishers.browser.test.ts`](../../../tests/browser/publishers.browser.test.ts) |

## Behavior

- `/app/publishers` lists and maintains publisher records with fake data in Spanish, English, and Catalan
- Required field: display name. Optional fields: email, phone, notes, and linked user id
- Every publisher row stores `tenant_id` and created and updated timestamps
- States are `active` and `inactive`. Maintain means list, create, edit, and mark inactive
- A publisher with no login stays a valid congregation record
- The coordinator of that congregation, or a global admin, may list, create, edit, mark inactive, link, and unlink
- A signed-in `member` cannot use this module. After the server rejects that caller, `/app/publishers` shows the access-denied page
- The coordinator of an inactive congregation may maintain publishers. A publisher member of an inactive congregation cannot
- An archived congregation stays closed for every non-admin member, including the coordinator
- A login link is allowed only inside the same congregation. At most one login per publisher and one publisher per login
- Invitation acceptance does not auto-link the new login to a publisher
- Reads and writes go through the tenant-scoped data layer
- Authorization stays on the Start server boundary. A UI route guard is not authorization
- Screens follow the shared light paper style
- Local and development data stay fake

## Gaps

- Later publisher login access is not implemented
- Congregation profile stays on a later change
- Repeatable demo load stays on a later change
