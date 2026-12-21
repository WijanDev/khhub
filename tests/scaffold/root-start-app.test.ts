import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function readJson(relativePath: string): Record<string, unknown> {
  return JSON.parse(readRepoFile(relativePath)) as Record<string, unknown>;
}

function stripJsonc(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const entries = readdirSync(dir);
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }

  return files;
}

describe('KH-021 root TanStack Start scaffold', () => {
  it('creates the root Start Worker files', () => {
    expect(existsSync(join(repoRoot, 'package.json'))).toBe(true);
    expect(existsSync(join(repoRoot, 'vite.config.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'wrangler.jsonc'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/__root.tsx'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/router.tsx'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/_public.index.tsx'))).toBe(true);
    expect(existsSync(join(repoRoot, 'tsconfig.json'))).toBe(true);
  });

  it('enables file-based routing on the root Vite config', () => {
    const viteConfig = readRepoFile('vite.config.ts');

    expect(viteConfig).toMatch(/tanstackStart\s*\(/);
    expect(viteConfig).not.toMatch(/routeFileIgnorePattern\s*:\s*['"]\.\+['"]/);
    expect(existsSync(join(repoRoot, 'src/routes'))).toBe(true);
  });

  it('uses the confirmed Cloudflare plugin order and local port 3000', () => {
    const viteConfig = readRepoFile('vite.config.ts');
    const cloudflareIndex = viteConfig.search(/cloudflare\s*\(\s*\{[\s\S]*viteEnvironment\s*:\s*\{\s*name\s*:\s*['"]ssr['"]/);
    const startIndex = viteConfig.search(/tanstackStart\s*\(/);
    const reactIndex = viteConfig.search(/\breact\s*\(/);

    expect(cloudflareIndex).toBeGreaterThanOrEqual(0);
    expect(startIndex).toBeGreaterThan(cloudflareIndex);
    expect(reactIndex).toBeGreaterThan(startIndex);
    expect(viteConfig).toMatch(/port\s*:\s*3000/);
  });

  it('targets a Cloudflare Worker and does not use Pages dist/client', () => {
    const wrangler = JSON.parse(stripJsonc(readRepoFile('wrangler.jsonc'))) as {
      main?: string;
      compatibility_flags?: string[];
      pages_build_output_dir?: string;
      d1_databases?: unknown;
      kv_namespaces?: unknown;
      r2_buckets?: unknown;
    };

    expect(wrangler.main).toBe('@tanstack/react-start/server-entry');
    expect(wrangler.compatibility_flags).toContain('nodejs_compat');
    expect(wrangler.pages_build_output_dir).toBeUndefined();
    expect(readRepoFile('wrangler.jsonc')).not.toMatch(/dist\/client/);
    expect(wrangler.d1_databases).toBeDefined();
    expect(wrangler.kv_namespaces).toBeDefined();
    expect(wrangler.r2_buckets).toEqual(
      expect.arrayContaining([expect.objectContaining({ binding: 'STORAGE' })]),
    );
  });

  it('keeps workspaces and current apps runnable beside separate Start scripts', () => {
    const pkg = readJson('package.json') as {
      workspaces?: string[];
      scripts?: Record<string, string>;
    };

    expect(pkg.workspaces).toEqual(['apps/*', 'packages/*']);
    expect(pkg.scripts?.dev).toBe('turbo run dev');
    expect(pkg.scripts?.['dev:start']).toBeTruthy();
    expect(pkg.scripts?.['build:start']).toBeTruthy();
    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(existsSync(join(repoRoot, 'apps/web/package.json'))).toBe(true);
    expect(existsSync(join(repoRoot, 'apps/api/package.json'))).toBe(true);
    expect(existsSync(join(repoRoot, 'packages/shared/package.json'))).toBe(true);
  });

  it('declares the Start Worker toolchain on the root manifest', () => {
    const pkg = readJson('package.json') as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const webPkg = readJson('apps/web/package.json') as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(pkg.dependencies?.['@tanstack/react-start']).toBe(
      webPkg.dependencies?.['@tanstack/react-start'],
    );
    expect(pkg.dependencies?.['@tanstack/react-router']).toBe(
      webPkg.dependencies?.['@tanstack/react-router'],
    );
    expect(pkg.devDependencies?.['@cloudflare/vite-plugin']).toBe(
      webPkg.devDependencies?.['@cloudflare/vite-plugin'],
    );
    expect(pkg.devDependencies?.['@vitejs/plugin-react']).toBe(
      webPkg.devDependencies?.['@vitejs/plugin-react'],
    );
    expect(pkg.devDependencies?.wrangler).toBe(webPkg.devDependencies?.wrangler);
  });

  it('leaves the current web app on disabled file-based routing and ports 5173/8787', () => {
    const webVite = readRepoFile('apps/web/vite.config.ts');
    const webPkg = readJson('apps/web/package.json') as { scripts?: Record<string, string> };
    const apiPkg = readJson('apps/api/package.json') as { scripts?: Record<string, string> };

    expect(webVite).toMatch(/routeFileIgnorePattern\s*:\s*['"]\.\+['"]/);
    expect(webVite).toMatch(/port\s*:\s*5173/);
    expect(webPkg.scripts?.dev).toBe('vite');
    expect(apiPkg.scripts?.dev).toBe('wrangler dev');
  });

  it('does not add Hono routes or custom Start entries', () => {
    const srcFiles = collectFiles(join(repoRoot, 'src'));
    const source = srcFiles
      .filter((file) => /\.(ts|tsx|js|jsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');

    expect(srcFiles.length).toBeGreaterThan(0);
    expect(source).not.toMatch(/from ['"]hono['"]/);
    expect(source).not.toMatch(/from ['"]hono\/client['"]/);
    expect(source).toMatch(/createServerFn/);
    expect(existsSync(join(repoRoot, 'src/ssr.tsx'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/client.tsx'))).toBe(false);
    expect(relative(repoRoot, join(repoRoot, 'src/routes/__root.tsx'))).toBe(
      'src/routes/__root.tsx',
    );
  });
});
