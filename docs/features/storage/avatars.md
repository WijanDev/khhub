# Avatars

**Status:** Hono API implemented and unauthenticated; root Start avatar routes require a session; web UI missing  
**Group:** storage

## Purpose

Store a user’s profile image in R2 and serve it back.

## Code

| Layer | Path |
| --- | --- |
| Hono router | [`apps/api/src/features/storage/presentation/router.ts`](../../../apps/api/src/features/storage/presentation/router.ts) `/storage/users/:userId/avatar` |
| Start route | [`src/routes/api/storage/users/$userId/avatar.ts`](../../../src/routes/api/storage/users/$userId/avatar.ts) |
| Use cases | [`upload-avatar.use-case.ts`](../../../src/server/storage/application/use-cases/upload-avatar.use-case.ts), [`get-avatar.use-case.ts`](../../../src/server/storage/application/use-cases/get-avatar.use-case.ts), [`delete-avatar.use-case.ts`](../../../src/server/storage/application/use-cases/delete-avatar.use-case.ts) |
| Key helper | [`r2-storage.ts`](../../../src/server/storage/infrastructure/r2-storage.ts) (`StoragePaths.userAvatar`) |
| User image field | Better Auth `user.image` — **not updated** by the avatar routes |

## Behavior

- Upload accepts jpeg/png/gif/webp/svg+xml, max 5 MB
- Object key: `users/{userId}/avatar`
- Hono GET returns the image with `Cache-Control: public, max-age=86400`
- Start GET requires a signed-in non-banned user and returns `Cache-Control: private`
- Start POST and DELETE require the session user id to match `:userId`, or admin
- Start POST and DELETE use `createCsrfMiddleware()` and reject a cross-origin mutation
- Hono upload response URL is `/api/storage/files/{key}`, which does not match the Worker mount (`/storage/files/{key}`)
- Start upload response URL is `/api/storage/users/{userId}/avatar`

## Gaps

- Anyone can replace or delete another user’s avatar on Hono
- `user.image` is not kept in sync
- Users list UI reads `image` but has no upload control
- Hono returned URL uses a stale `/api` prefix
