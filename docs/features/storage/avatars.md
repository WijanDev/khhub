# Avatars

**Status:** Start avatar routes require a session; web UI missing  
**Group:** storage

## Purpose

Store a user’s profile image in R2 and serve it back.

## Code

| Layer | Path |
| --- | --- |
| Start route | [`src/routes/api/storage/users/$userId/avatar.ts`](../../../src/routes/api/storage/users/$userId/avatar.ts) |
| Use cases | [`upload-avatar.use-case.ts`](../../../src/server/storage/application/use-cases/upload-avatar.use-case.ts), [`get-avatar.use-case.ts`](../../../src/server/storage/application/use-cases/get-avatar.use-case.ts), [`delete-avatar.use-case.ts`](../../../src/server/storage/application/use-cases/delete-avatar.use-case.ts) |
| Key helper | [`r2-storage.ts`](../../../src/server/storage/infrastructure/r2-storage.ts) (`StoragePaths.userAvatar`) |
| User image field | Better Auth `user.image` — **not updated** by the avatar routes |
| Tests | [`tests/storage/storage-server-routes.test.ts`](../../../tests/storage/storage-server-routes.test.ts) |

## Behavior

- Upload accepts jpeg/png/gif/webp/svg+xml, max 5 MB
- Object key: `users/{userId}/avatar`
- GET requires a signed-in non-banned user and returns `Cache-Control: private`
- POST and DELETE require the session user id to match `:userId`, or admin
- POST and DELETE use `createCsrfMiddleware()` and reject a cross-origin mutation
- Upload response URL is `/api/storage/users/{userId}/avatar`

## Gaps

- `user.image` is not kept in sync
- Users list UI reads `image` but has no upload control
