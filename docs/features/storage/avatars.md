# Avatars

**Status:** API implemented; web UI missing; unauthenticated  
**Group:** storage

## Purpose

Store a user’s profile image in R2 and serve it back.

## Code

| Layer | Path |
| --- | --- |
| Router | [`apps/api/src/features/storage/presentation/router.ts`](../../../apps/api/src/features/storage/presentation/router.ts) `/storage/users/:userId/avatar` |
| Use cases | [`upload-avatar.use-case.ts`](../../../apps/api/src/features/storage/application/use-cases/upload-avatar.use-case.ts), [`get-avatar.use-case.ts`](../../../apps/api/src/features/storage/application/use-cases/get-avatar.use-case.ts), [`delete-avatar.use-case.ts`](../../../apps/api/src/features/storage/application/use-cases/delete-avatar.use-case.ts) |
| Key helper | [`r2-storage.ts`](../../../apps/api/src/features/storage/infrastructure/r2-storage.ts) (`StoragePaths.userAvatar`) |
| User image field | Better Auth `user.image` — **not updated** by the avatar routes |

## Behavior

- Upload accepts jpeg/png/gif/webp/svg+xml, max 5 MB
- Object key: `users/{userId}/avatar`
- GET returns the image with `Cache-Control: public, max-age=86400`
- Upload response URL is `/api/storage/files/{key}`, which does not match the Worker mount (`/storage/files/{key}`)

## Gaps

- Anyone can replace or delete another user’s avatar
- `user.image` is not kept in sync
- Users list UI reads `image` but has no upload control
- Returned URL uses a stale `/api` prefix
