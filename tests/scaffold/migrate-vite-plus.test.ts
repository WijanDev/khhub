import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function readJson(relativePath: string): Record<string, unknown> {
  return JSON.parse(readRepoFile(relativePath)) as Record<string, unknown>;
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

describe('KH-33 migrate the unified app toolchain to Vite+', () => {
  it('adds vite-plus, keeps Node 26, and does not enable Vitest browser mode', () => {
    const pkg = readJson('package.json') as {
      engines?: { node?: string };
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };

    expect(pkg.devDependencies?.['vite-plus'] ?? pkg.dependencies?.['vite-plus']).toBeTruthy();
    expect(pkg.engines?.node).toBe('>=26.0.0');
    expect(readRepoFile('.nvmrc').trim()).toBe('26');
    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(readRepoFile('package.json')).not.toMatch(
      /vitest\/browser|@vitest\/browser-playwright|playwright/
    );
    expect(pkg.devDependencies?.playwright).toBeUndefined();
    expect(pkg.devDependencies?.['@vitest/browser-playwright']).toBeUndefined();
  });

  it('wraps Vite+ commands in the existing npm scripts used by CI', () => {
    const pkg = readJson('package.json') as { scripts?: Record<string, string> };
    const ci = readRepoFile('.github/workflows/ci.yml');

    expect(pkg.scripts?.dev).toMatch(/\bvp\b.*\bdev\b/);
    expect(pkg.scripts?.['dev:start']).toMatch(/\bvp\b.*\bdev\b/);
    expect(pkg.scripts?.build).toMatch(/\bvp\b.*\bbuild\b/);
    expect(pkg.scripts?.preview).toMatch(/\bvp\b.*\bpreview\b/);
    expect(pkg.scripts?.test).toMatch(/\bvp\b.*\btest\b/);
    expect(pkg.scripts?.['test:coverage']).toMatch(/\bvp\b.*\btest\b/);
    expect(pkg.scripts?.lint).toMatch(/\bvp\b.*\blint\b/);
    expect(pkg.scripts?.fmt).toMatch(/\bvp\b.*\bfmt\b/);
    expect(pkg.scripts?.typecheck).toBe('tsc --noEmit');

    expect(ci).toMatch(/npm ci/);
    expect(ci).toMatch(/npm run test:coverage/);
    expect(ci).toMatch(/npm run typecheck/);
    expect(ci).toMatch(/npm run build/);
    expect(ci).toMatch(/node-version: 26/);
    expect(ci).not.toMatch(/\bvp (test|build|check)\b/);
  });

  it('moves Vite and Vitest config onto vite-plus and keeps the Start plugin order', () => {
    const viteConfig = readRepoFile('vite.config.ts');
    const cloudflareIndex = viteConfig.search(
      /cloudflare\s*\(\s*\{[\s\S]*viteEnvironment\s*:\s*\{\s*name\s*:\s*['"]ssr['"]/
    );
    const startIndex = viteConfig.search(/tanstackStart\s*\(/);
    const reactIndex = viteConfig.search(/\breact\s*\(/);

    expect(viteConfig).toMatch(/from ['"]vite-plus['"]/);
    expect(viteConfig).not.toMatch(/from ['"]vite['"]/);
    expect(viteConfig).toMatch(/persistState:\s*\{\s*path:\s*['"]\.wrangler\/state['"]\s*\}/);
    expect(viteConfig).toMatch(/port\s*:\s*3000/);
    expect(cloudflareIndex).toBeGreaterThanOrEqual(0);
    expect(startIndex).toBeGreaterThan(cloudflareIndex);
    expect(reactIndex).toBeGreaterThan(startIndex);
    expect(viteConfig).toMatch(/lint\s*:/);
    expect(viteConfig).toMatch(/fmt\s*:/);
    expect(existsSync(join(repoRoot, 'vitest.config.ts'))).toBe(true);
    expect(readRepoFile('vitest.config.ts')).toMatch(/from ['"]vite-plus['"]/);
    expect(readRepoFile('vitest.config.ts')).toMatch(/include:\s*\[['"]tests\/\*\*/);
  });

  it('rewrites test imports to vite-plus/test and keeps Oxlint on Vite+ imports', () => {
    const testFiles = collectFiles(join(repoRoot, 'tests')).filter((file) =>
      /\.(ts|tsx)$/.test(file)
    );
    const source = testFiles.map((file) => readFileSync(file, 'utf8')).join('\n');
    const viteConfig = readRepoFile('vite.config.ts');

    expect(testFiles.length).toBeGreaterThan(0);
    expect(source).toMatch(/from ['"]vite-plus\/test['"]/);
    expect(source).not.toMatch(/from ['"]vitest['"]/);
    expect(source).not.toMatch(/from ['"]vitest\/config['"]/);
    expect(viteConfig).toMatch(/vite-plus\/prefer-vite-plus-imports/);
  });

  it('keeps npm CI wrappers and documents Vite+ as the current toolchain', () => {
    const testing = readRepoFile('docs/stack/testing.md');
    const monorepo = readRepoFile('docs/stack/monorepo.md');
    const docs = readRepoFile('docs/docs.md');
    const agents = readRepoFile('AGENTS.md');

    expect(testing).toMatch(/Vite\+/);
    expect(testing).toMatch(/Oxlint|Oxfmt/);
    expect(testing).toMatch(/KH-32/);
    expect(testing).not.toMatch(/Later toolchain/);
    expect(monorepo).toMatch(/vite-plus|Vite\+/);
    expect(docs).toMatch(/Vite\+/);
    expect(docs).not.toMatch(/later toolchain move to Vite\+/i);
    expect(agents).toMatch(/npm test/);
    expect(agents).toMatch(/npm run typecheck/);
    expect(agents).not.toMatch(/Vite\+ and Vitest browser mode are \[KH-33\]/);
  });
});
