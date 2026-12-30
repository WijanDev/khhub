import { createD1CongregationClient } from '@/server/congregations/sql';
import { getStorageUseCases } from '@/server/storage/storage-use-cases';
import type { Env } from '@/server/env';
import {
  requireActiveTenantMembership,
  requireTenantMutation,
  resolveCurrentTenant,
} from '@/server/tenancy/current-tenant';
import {
  authErrorResponse,
  requireAvatarWrite,
  requireStorageSession,
  type StorageSession,
} from './storage-auth';
import {
  assertAvatarUserId,
  assertTenantFileKey,
  avatarObjectKey,
  decodeStorageKey,
  withSanitizedFileName,
} from './storage-keys';

type SessionArg = StorageSession | null | undefined;

async function resolveSession(
  env: Env,
  request: Request,
  session: SessionArg,
): Promise<StorageSession | Response> {
  if (session === null) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session) {
    if (session.user.banned === true) {
      return Response.json({ error: 'Forbidden: banned' }, { status: 403 });
    }
    return session;
  }

  try {
    return await requireStorageSession(env, request);
  } catch (error) {
    return authErrorResponse(error);
  }
}

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

async function authorizeTenantFiles(
  env: Env,
  session: StorageSession,
  tenantId: string,
  mutation: boolean,
): Promise<Response | null> {
  try {
    const current = await resolveCurrentTenant(createD1CongregationClient(env.DB), {
      id: session.user.id,
      role: session.user.role ?? null,
      banned: session.user.banned === true,
    });
    if (mutation) {
      requireTenantMutation(current, tenantId);
    } else {
      requireActiveTenantMembership(current, tenantId);
    }
    return null;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'Unauthorized' || error.message.startsWith('Forbidden'))
    ) {
      return authErrorResponse(error);
    }
    return jsonError('Forbidden: membership required', 403);
  }
}

async function readUploadFile(request: Request): Promise<File | Response> {
  const formData = await request.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) {
    return jsonError('No file provided', 400);
  }
  const sanitized = withSanitizedFileName(file);
  if (!sanitized) {
    return jsonError('Invalid filename', 400);
  }
  return sanitized;
}

function privateFileResponse(
  data: ReadableStream | Blob,
  info: { size: number; contentType?: string; etag?: string },
  fallbackType: string,
): Response {
  return new Response(data, {
    headers: {
      'Content-Type': info.contentType || fallbackType,
      'Content-Length': info.size.toString(),
      ...(info.etag ? { ETag: info.etag } : {}),
      'Cache-Control': 'private',
    },
  });
}

export async function uploadTenantFileHandler(
  env: Env,
  request: Request,
  params: { tenantId: string },
  session?: SessionArg,
): Promise<Response> {
  const resolved = await resolveSession(env, request, session);
  if (resolved instanceof Response) {
    return resolved;
  }
  const denied = await authorizeTenantFiles(env, resolved, params.tenantId, true);
  if (denied) {
    return denied;
  }

  const file = await readUploadFile(request);
  if (file instanceof Response) {
    return file;
  }

  try {
    const result = await getStorageUseCases(env).uploadTenantFile.execute(params.tenantId, file);
    return Response.json(
      {
        message: 'File uploaded',
        file: {
          key: result.key,
          size: result.size,
          contentType: file.type,
          originalName: file.name,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message === 'File too large') {
      return jsonError('File too large', 400);
    }
    return jsonError('Failed to upload file', 500);
  }
}

export async function listTenantFilesHandler(
  env: Env,
  request: Request,
  params: { tenantId: string },
  session?: SessionArg,
): Promise<Response> {
  const resolved = await resolveSession(env, request, session);
  if (resolved instanceof Response) {
    return resolved;
  }
  const denied = await authorizeTenantFiles(env, resolved, params.tenantId, false);
  if (denied) {
    return denied;
  }

  try {
    const url = new URL(request.url);
    const cursor = url.searchParams.get('cursor') ?? undefined;
    const limit = Number.parseInt(url.searchParams.get('limit') || '50', 10);
    const result = await getStorageUseCases(env).listTenantFiles.execute(
      params.tenantId,
      limit,
      cursor,
    );
    return Response.json({
      files: result.files,
      hasMore: result.truncated,
      cursor: result.cursor,
    });
  } catch {
    return jsonError('Failed to list files', 500);
  }
}

function rejectUnsafeTenantKey(tenantId: string, rawKey: string): string | Response {
  const key = decodeStorageKey(rawKey);
  if (!assertTenantFileKey(tenantId, key)) {
    return jsonError('Invalid file key', 400);
  }
  return key;
}

export async function getTenantFileInfoHandler(
  env: Env,
  request: Request,
  params: { tenantId: string; key: string },
  session?: SessionArg,
): Promise<Response> {
  const resolved = await resolveSession(env, request, session);
  if (resolved instanceof Response) {
    return resolved;
  }
  const denied = await authorizeTenantFiles(env, resolved, params.tenantId, false);
  if (denied) {
    return denied;
  }

  const key = rejectUnsafeTenantKey(params.tenantId, params.key);
  if (key instanceof Response) {
    return key;
  }

  try {
    const info = await getStorageUseCases(env).getFileInfo.execute(key);
    if (!info) {
      return jsonError('File not found', 404);
    }
    return Response.json({
      file: {
        key: info.key,
        size: info.size,
        contentType: info.contentType,
        etag: info.etag,
        uploaded: info.uploaded,
        metadata: info.metadata,
      },
    });
  } catch {
    return jsonError('Failed to get file info', 500);
  }
}

export async function downloadTenantFileHandler(
  env: Env,
  request: Request,
  params: { tenantId: string; key: string },
  session?: SessionArg,
): Promise<Response> {
  const resolved = await resolveSession(env, request, session);
  if (resolved instanceof Response) {
    return resolved;
  }
  const denied = await authorizeTenantFiles(env, resolved, params.tenantId, false);
  if (denied) {
    return denied;
  }

  const key = rejectUnsafeTenantKey(params.tenantId, params.key);
  if (key instanceof Response) {
    return key;
  }

  try {
    const file = await getStorageUseCases(env).downloadFile.execute(key);
    if (!file) {
      return jsonError('File not found', 404);
    }
    return privateFileResponse(file.data, file.info, 'application/octet-stream');
  } catch {
    return jsonError('Failed to download file', 500);
  }
}

export async function deleteTenantFileHandler(
  env: Env,
  request: Request,
  params: { tenantId: string; key: string },
  session?: SessionArg,
): Promise<Response> {
  const resolved = await resolveSession(env, request, session);
  if (resolved instanceof Response) {
    return resolved;
  }
  const denied = await authorizeTenantFiles(env, resolved, params.tenantId, true);
  if (denied) {
    return denied;
  }

  const key = rejectUnsafeTenantKey(params.tenantId, params.key);
  if (key instanceof Response) {
    return key;
  }

  try {
    const success = await getStorageUseCases(env).deleteFile.execute(key);
    if (!success) {
      return jsonError('File not found', 404);
    }
    return Response.json({ message: 'File deleted', path: key });
  } catch {
    return jsonError('Failed to delete file', 500);
  }
}

export async function uploadAvatarHandler(
  env: Env,
  request: Request,
  params: { userId: string },
  session?: SessionArg,
): Promise<Response> {
  const resolved = await resolveSession(env, request, session);
  if (resolved instanceof Response) {
    return resolved;
  }
  if (!assertAvatarUserId(params.userId)) {
    return jsonError('Invalid user id', 400);
  }
  try {
    requireAvatarWrite(resolved, params.userId);
  } catch (error) {
    return authErrorResponse(error);
  }

  const file = await readUploadFile(request);
  if (file instanceof Response) {
    return file;
  }

  try {
    const result = await getStorageUseCases(env).uploadAvatar.execute(params.userId, file);
    return Response.json(
      {
        message: 'Avatar uploaded',
        avatar: {
          key: result.key,
          url: `/api/storage/users/${params.userId}/avatar`,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message === 'Invalid file type. Only images allowed.') {
      return jsonError('Invalid file type. Only images allowed.', 400);
    }
    if (error instanceof Error && error.message === 'File too large. Max 5MB for avatars.') {
      return jsonError('File too large. Max 5MB for avatars.', 400);
    }
    return jsonError('Failed to upload avatar', 500);
  }
}

export async function downloadAvatarHandler(
  env: Env,
  request: Request,
  params: { userId: string },
  session?: SessionArg,
): Promise<Response> {
  const resolved = await resolveSession(env, request, session);
  if (resolved instanceof Response) {
    return resolved;
  }
  if (!assertAvatarUserId(params.userId)) {
    return jsonError('Invalid user id', 400);
  }
  if (avatarObjectKey(params.userId).includes('..')) {
    return jsonError('Invalid file key', 400);
  }

  try {
    const file = await getStorageUseCases(env).getAvatar.execute(params.userId);
    if (!file) {
      return jsonError('Avatar not found', 404);
    }
    return privateFileResponse(file.data, file.info, 'image/png');
  } catch {
    return jsonError('Failed to get avatar', 500);
  }
}

export async function deleteAvatarHandler(
  env: Env,
  request: Request,
  params: { userId: string },
  session?: SessionArg,
): Promise<Response> {
  const resolved = await resolveSession(env, request, session);
  if (resolved instanceof Response) {
    return resolved;
  }
  if (!assertAvatarUserId(params.userId)) {
    return jsonError('Invalid user id', 400);
  }
  try {
    requireAvatarWrite(resolved, params.userId);
  } catch (error) {
    return authErrorResponse(error);
  }

  try {
    const success = await getStorageUseCases(env).deleteAvatar.execute(params.userId);
    if (!success) {
      return jsonError('Avatar not found', 404);
    }
    return Response.json({ message: 'Avatar deleted' });
  } catch {
    return jsonError('Failed to delete avatar', 500);
  }
}
