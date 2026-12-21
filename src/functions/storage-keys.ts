const CONSERVATIVE_FILENAME = /[^A-Za-z0-9._-]/g;

export function sanitizeFilename(originalName: string): string | null {
  const segments = originalName.split(/[/\\]/).filter(Boolean);
  const base = segments.at(-1) ?? '';
  if (!base || base === '.' || base === '..') {
    return null;
  }

  const sanitized = base.replace(CONSERVATIVE_FILENAME, '_');
  if (!sanitized || sanitized === '.' || sanitized === '..') {
    return null;
  }

  return sanitized;
}

export function decodeStorageKey(splat: string | undefined): string {
  if (!splat) {
    return '';
  }

  try {
    return decodeURIComponent(splat);
  } catch {
    return splat;
  }
}

export function assertTenantFileKey(tenantId: string, key: string): boolean {
  if (!tenantId || !key) {
    return false;
  }
  if (key.includes('..') || key.startsWith('/')) {
    return false;
  }

  const prefix = `tenants/${tenantId}/files/`;
  return key.startsWith(prefix) && key.length > prefix.length;
}

export function assertAvatarUserId(userId: string): boolean {
  return Boolean(userId) && !userId.includes('..') && !userId.includes('/') && !userId.startsWith('/');
}

export function avatarObjectKey(userId: string): string {
  return `users/${userId}/avatar`;
}

export function withSanitizedFileName(file: File): File | null {
  const name = sanitizeFilename(file.name);
  if (!name) {
    return null;
  }
  if (name === file.name) {
    return file;
  }
  return new File([file], name, { type: file.type, lastModified: file.lastModified });
}
