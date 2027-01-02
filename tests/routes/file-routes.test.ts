import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

const requiredRouteFiles = [
  'src/routes/__root.tsx',
  'src/routes/_public.tsx',
  'src/routes/_public.index.tsx',
  'src/routes/_public.about.tsx',
  'src/routes/auth.tsx',
  'src/routes/auth.signin.tsx',
  'src/routes/auth.signup.tsx',
  'src/routes/auth.invite.tsx',
  'src/routes/auth.forgot-password.tsx',
  'src/routes/auth.reset-password.tsx',
  'src/routes/auth.verify-email.tsx',
  'src/routes/app.tsx',
  'src/routes/app.index.tsx',
  'src/routes/app.dashboard.tsx',
  'src/routes/app.users.tsx',
  'src/routes/app.invitations.tsx',
  'src/routes/app.tenants.tsx',
  'src/routes/app.congregation.tsx',
  'src/routes/app.publishers.tsx',
  'src/routes/app.settings.tsx',
] as const;

const requiredFeatureFiles = [
  'src/features/public/presentation/pages/home.tsx',
  'src/features/public/presentation/pages/about.tsx',
  'src/features/public/presentation/ui/public-layout.tsx',
  'src/features/auth/presentation/layout.tsx',
  'src/features/auth/presentation/pages/signin.tsx',
  'src/features/auth/presentation/pages/signup.tsx',
  'src/features/auth/presentation/pages/invite.tsx',
  'src/features/auth/presentation/pages/forgot-password.tsx',
  'src/features/auth/presentation/pages/reset-password.tsx',
  'src/features/auth/presentation/pages/verify-email.tsx',
  'src/features/app/presentation/layout.tsx',
  'src/features/app/presentation/pages/dashboard.tsx',
  'src/features/users/presentation/pages/users.tsx',
  'src/features/invitations/presentation/pages/invitations.tsx',
  'src/features/tenants/presentation/pages/tenants.tsx',
  'src/features/congregations/presentation/pages/congregation-access.tsx',
  'src/features/publishers/presentation/pages/publishers.tsx',
  'src/features/settings/presentation/pages/settings.tsx',
] as const;

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

describe('KH-024 file-based routing inventory', () => {
  it('adds the current product URLs as root file routes', () => {
    for (const relativePath of requiredRouteFiles) {
      expect(existsSync(join(repoRoot, relativePath)), relativePath).toBe(true);
    }
  });

  it('keeps users, tenants, and settings as leaf routes without index files', () => {
    expect(existsSync(join(repoRoot, 'src/routes/app.users.tsx'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/app.tenants.tsx'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/app.settings.tsx'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/app.users.index.tsx'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/app.tenants.index.tsx'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/app.settings.index.tsx'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/app/users/index.tsx'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/index.tsx'))).toBe(false);
  });

  it('loads the generated route tree from src/router.tsx', () => {
    const router = readRepoFile('src/router.tsx');
    expect(router).toMatch(/routeTree\.gen/);
    expect(router).toMatch(/export function getRouter/);
  });

  it('keeps routeTree.gen.ts gitignored', () => {
    expect(readRepoFile('.gitignore')).toMatch(/routeTree\.gen\.ts/);
  });

  it('copies current pages and layouts into root src/features as components', () => {
    for (const relativePath of requiredFeatureFiles) {
      expect(existsSync(join(repoRoot, relativePath)), relativePath).toBe(true);
      const source = readRepoFile(relativePath);
      expect(source, relativePath).not.toMatch(/createRoute\s*\(/);
    }
  });

  it('keeps route files as thin adapters without page markup, forms, or Query hooks', () => {
    const routeFiles = collectFiles(join(repoRoot, 'src/routes')).filter((file) =>
      /\.(ts|tsx)$/.test(file),
    );

    expect(routeFiles.length).toBeGreaterThan(0);

    for (const file of routeFiles) {
      const source = readFileSync(file, 'utf8');
      expect(source, file).not.toMatch(/useQuery|useSuspenseQuery|useMutation|useQueryClient/);
      expect(source, file).not.toMatch(/<form[\s>]/i);
      expect(source, file).not.toMatch(/useForm\s*\(/);
      expect(source, file).not.toMatch(/from ['"]react-i18next['"]/);
      if (!file.endsWith('__root.tsx')) {
        expect(source, file).toMatch(/createFileRoute\s*\(/);
      }
    }
  });

  it('does not add extra Start JSON server routes, Hono routes, or a public deploy script', () => {
    const srcFiles = collectFiles(join(repoRoot, 'src'));
    const source = srcFiles
      .filter((file) => /\.(ts|tsx|js|jsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');

    expect(source).toMatch(/createServerFn/);
    expect(existsSync(join(repoRoot, 'src/routes/api/auth/$.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/api/users'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/tenants'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/server.ts'))).toBe(false);

    const pkg = JSON.parse(readRepoFile('package.json')) as {
      scripts?: Record<string, string>;
    };
    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(existsSync(join(repoRoot, 'apps'))).toBe(false);
  });

  it('serves the unified Start app with file-based routing on port 3000', () => {
    const viteConfig = readRepoFile('vite.config.ts');

    expect(viteConfig).toMatch(/tanstackStart\s*\(/);
    expect(viteConfig).toMatch(/port\s*:\s*3000/);
    expect(existsSync(join(repoRoot, 'src/router.tsx'))).toBe(true);
  });

  it('trusts the Start origin and keeps WEB_APP_URL on port 3000', () => {
    const authConfig = readRepoFile('src/server/auth/better-auth.ts');

    expect(authConfig).toMatch(/env\.WEB_APP_URL/);
    expect(authConfig).toMatch(/trustedOrigins:\s*\[startOrigin\]/);
    expect(authConfig).not.toMatch(/localhost:5173/);
    expect(readRepoFile('wrangler.jsonc')).toContain('"WEB_APP_URL": "http://localhost:3000"');
  });

  it('drops the leftover session console.log on the root app loader copy', () => {
    const layout = readRepoFile('src/features/app/presentation/layout.tsx');
    expect(layout).not.toMatch(/console\.log\(\s*["']session["']/);
  });
});
