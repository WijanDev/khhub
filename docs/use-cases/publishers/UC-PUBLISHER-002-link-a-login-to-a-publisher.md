# UC-PUBLISHER-002 — Link a login to a publisher

- **Status:** tested
- **Area:** publishers
- **Feature docs:** [publishers](../../features/publishers/publishers.md)

## Actor and goal

A coordinator of a congregation, or a global admin, links or unlinks a same-congregation login and a publisher. A publisher without a login stays valid.

## Scope

- In: link and unlink; same congregation only; at most one login per publisher and one publisher per login
- Out: invitation acceptance auto-linking a login; later publisher self-service

## Preconditions

- Signed-in, non-banned coordinator of that congregation, or global admin
- The login belongs to the same congregation as the publisher

## Main flow

1. The authorized person links a same-congregation login to a publisher
2. The login points at that publisher
3. The authorized person can unlink them
4. After unlink, the publisher remains a congregation record with no login

## Failure flows

- Login from another congregation → rejected
- Second link that would give that login or that publisher a second partner → rejected
- Invitation acceptance does not by itself link the new login
- Unauthorized callers → rejected on the server

## Authorization

- Same as list and maintain publishers
- Linking may touch auth and session paths; authorization stays on the server boundary

## Acceptance tests

- [x] Happy path: same-congregation link succeeds
- [x] Unlink leaves the publisher valid with no login
- [x] Cross-congregation link rejected
- [x] Uniqueness violation rejected
- [x] Invitation acceptance does not auto-link
- [x] Unauthorized callers rejected

Tests: [`tests/publishers/publishers.test.ts`](../../../tests/publishers/publishers.test.ts), [`tests/functions/publishers-authz.test.ts`](../../../tests/functions/publishers-authz.test.ts), [`tests/routes/publishers-pages.test.tsx`](../../../tests/routes/publishers-pages.test.tsx), [`tests/browser/publishers.browser.test.ts`](../../../tests/browser/publishers.browser.test.ts)
