# UC-PUBLISHER-001 — List and maintain publishers

- **Status:** tested
- **Area:** publishers
- **Feature docs:** [publishers](../../features/publishers/publishers.md)

## Actor and goal

A coordinator of a congregation, or a global admin, lists and maintains that congregation's publisher records. A publisher may have no login. Success is a tenant-scoped list plus create, edit, and mark inactive, with fake data only.

## Scope

- In: required display name; optional email, phone, and notes; optional linked user id; `tenant_id`; timestamps; states `active` and `inactive`; list, create, edit, mark inactive; `/app/publishers`; Spanish, English, and Catalan
- Out: hard delete; a signed-in `member` using this module; later publisher login access; congregation profile; other congregation modules; real personal data

## Preconditions

- Signed-in, non-banned session
- Caller is the coordinator of the current congregation, or a global admin
- Congregation records go through the tenant-scoped data layer

## Main flow

1. The authorized person opens publishers
2. The server returns that congregation's publisher records
3. The person creates a publisher with a display name
4. The person edits optional fields
5. The person marks a publisher inactive
6. A publisher with no login remains a valid congregation record

## Failure flows

- Anonymous caller → unauthorized
- Banned caller → forbidden
- Signed-in `member` → forbidden
- Caller from another congregation → forbidden
- Missing display name → rejected
- Unknown publisher → not found
- Hard delete is not offered
- Inactive congregation: coordinator may maintain; a publisher member cannot use this module
- Archived congregation: closed for every non-admin member, including the coordinator

## Authorization

- Anonymous: rejected
- Signed-in `member`: rejected
- Coordinator of that congregation: list and maintain
- Global admin: list and maintain
- UI route guard is not authorization

## Acceptance tests

- [x] Happy path: authorized person lists, creates, edits, and marks inactive with fake data
- [x] Publisher with no login stays valid
- [x] Unauthorized / forbidden for anonymous, banned, member, and other-congregation callers
- [x] Validation: missing display name
- [x] Isolation: two congregations
- [x] Inactive and archived congregation rules

Tests: [`tests/publishers/publishers.test.ts`](../../../tests/publishers/publishers.test.ts), [`tests/functions/publishers-authz.test.ts`](../../../tests/functions/publishers-authz.test.ts), [`tests/routes/publishers-pages.test.tsx`](../../../tests/routes/publishers-pages.test.tsx), [`tests/browser/publishers.browser.test.ts`](../../../tests/browser/publishers.browser.test.ts)
