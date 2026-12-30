import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';
import {
  CreateTenantSchema,
  SignInSchema,
  SignUpSchema,
  UpdateUserSchema,
  UserSchema,
  AddUserToTenantSchema,
  UpdateUserRoleSchema,
  safeParse,
  validate,
} from '../../src/shared';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function readJson(relativePath: string): Record<string, unknown> {
  return JSON.parse(readRepoFile(relativePath)) as Record<string, unknown>;
}

const liveUser = {
  id: 'user-1',
  email: 'member@example.com',
  name: 'Member',
  image: null,
  emailVerified: true,
  role: 'user' as const,
  banned: false,
  createdAt: '2026-12-20T00:00:00.000Z',
  updatedAt: '2026-12-20T00:00:00.000Z',
};

describe('KH-022 flatten shared schemas', () => {
  it('places shared types, schemas, and validation helpers under root src/shared', () => {
    expect(existsSync(join(repoRoot, 'src/shared/index.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/shared/types/index.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/shared/types/common.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/shared/types/auth.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/shared/types/tenant.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/shared/types/user.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/shared/validation/index.ts'))).toBe(true);
  });

  it('declares zod on the root package and keeps the existing override', () => {
    const pkg = readJson('package.json') as {
      dependencies?: Record<string, string>;
      overrides?: { zod?: string };
    };

    expect(pkg.dependencies?.zod).toBeTruthy();
    expect(pkg.overrides?.zod).toBe('4.6.7');
  });

  it('keeps validation helpers working on the root modules', () => {
    const schema = SignInSchema;
    const valid = validate(schema, { email: 'member@example.com', password: 'password1' });
    const invalid = validate(schema, { email: 'not-an-email', password: 'short' });

    expect(valid.success).toBe(true);
    expect(invalid.success).toBe(false);
    expect(safeParse(schema, { email: 'member@example.com', password: 'password1' })).toEqual({
      email: 'member@example.com',
      password: 'password1',
    });
    expect(safeParse(schema, { email: 'bad', password: 'password1' })).toBeNull();
  });

  it('keeps sign-in, sign-up, tenant, and membership schemas working', () => {
    expect(SignInSchema.safeParse({ email: 'member@example.com', password: 'password1' }).success).toBe(true);
    expect(SignUpSchema.safeParse({
      name: 'Member',
      email: 'member@example.com',
      password: 'password1',
    }).success).toBe(true);
    expect(CreateTenantSchema.safeParse({ name: 'North Hall', slug: 'north-hall' }).success).toBe(true);
    expect(CreateTenantSchema.safeParse({ name: 'North Hall', slug: 'North Hall' }).success).toBe(false);
    expect(AddUserToTenantSchema.safeParse({ tenant_id: 'tenant-1' }).success).toBe(true);
    expect(UpdateUserRoleSchema.safeParse({ role: 'coordinator' }).success).toBe(true);
    expect(UpdateUserRoleSchema.safeParse({ role: 'admin' }).success).toBe(false);
    expect(UpdateUserRoleSchema.safeParse({ role: 'coordinador' }).success).toBe(false);
    expect(SignInSchema.safeParse({ email: 'bad', password: 'password1' }).success).toBe(false);
  });

  it('aligns UserSchema with Better Auth image, role, and banned fields', () => {
    expect(UserSchema.safeParse(liveUser).success).toBe(true);
    expect(UserSchema.safeParse({
      ...liveUser,
      image: undefined,
      role: undefined,
      banned: undefined,
      avatarUrl: null,
      status: 'active',
    }).success).toBe(false);
    expect('avatarUrl' in UserSchema.shape).toBe(false);
    expect('status' in UserSchema.shape).toBe(false);
    expect('image' in UserSchema.shape).toBe(true);
    expect('role' in UserSchema.shape).toBe(true);
    expect('banned' in UserSchema.shape).toBe(true);
  });

  it('aligns UpdateUserSchema with image, role, and banned', () => {
    expect(UpdateUserSchema.safeParse({
      name: 'Updated',
      image: 'https://cdn.example.com/avatar.png',
      role: 'admin',
      banned: true,
    }).success).toBe(true);
    expect('avatar_url' in UpdateUserSchema.shape).toBe(false);
    expect('status' in UpdateUserSchema.shape).toBe(false);
    expect('image' in UpdateUserSchema.shape).toBe(true);
    expect('role' in UpdateUserSchema.shape).toBe(true);
    expect('banned' in UpdateUserSchema.shape).toBe(true);
  });

  it('lets root auth pages import schemas from src/shared', () => {
    expect(readRepoFile('src/features/auth/presentation/pages/signin.tsx')).toMatch(
      /from ['"]@shared(?:\/[^'"]*)?['"]/,
    );
    expect(readRepoFile('src/features/auth/presentation/pages/invite.tsx')).toMatch(
      /from ['"]@shared(?:\/[^'"]*)?['"]/,
    );
    expect(readRepoFile('src/features/users/presentation/pages/users.tsx')).not.toMatch(
      /@khhub\/shared/,
    );
  });

  it('keeps shared schemas on root src/shared after the shim is gone', () => {
    expect(existsSync(join(repoRoot, 'src/shared/index.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'packages'))).toBe(false);
    expect(readRepoFile('src/shared/index.ts')).toMatch(/types|validation/);
  });

  it('does not add a private server function, Hono route, or deploy script', () => {
    const pkg = readJson('package.json') as { scripts?: Record<string, string> };
    const sharedSource = [
      'src/shared/index.ts',
      'src/shared/types/user.ts',
      'src/shared/validation/index.ts',
    ]
      .filter((path) => existsSync(join(repoRoot, path)))
      .map((path) => readRepoFile(path))
      .join('\n');

    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(sharedSource).not.toMatch(/from ['"]hono['"]/);
    expect(sharedSource).not.toMatch(/createServerFn/);
    expect(pkg.scripts?.dev).toBe('vp dev --port 3000');
    expect(pkg.scripts?.['dev:start']).toBe('vp dev --port 3000');
  });
});
