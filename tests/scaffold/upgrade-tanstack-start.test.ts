import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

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

function installedVersion(packageName: string): string {
  const pkg = readJson(`node_modules/${packageName}/package.json`) as { version?: string };
  return pkg.version ?? '';
}

function satisfiesMinimum(version: string, minimum: string): boolean {
  const parse = (value: string) =>
    value
      .replace(/^[^\d]*/, '')
      .split('.')
      .map((part) => Number.parseInt(part, 10) || 0);
  const left = parse(version);
  const right = parse(minimum);
  for (let index = 0; index < 3; index += 1) {
    if ((left[index] ?? 0) > (right[index] ?? 0)) {
      return true;
    }
    if ((left[index] ?? 0) < (right[index] ?? 0)) {
      return false;
    }
  }
  return true;
}

describe('KH-46 TanStack Start upgrade', () => {
  it('declares latest stable Start and matching Router, not 1.168.0', () => {
    const pkg = readJson('package.json') as {
      dependencies?: Record<string, string>;
    };
    const lock = readJson('package-lock.json') as {
      packages?: Record<string, { version?: string }>;
    };

    expect(pkg.dependencies?.['@tanstack/react-start']).toBe('1.170.3');
    expect(pkg.dependencies?.['@tanstack/react-router']).toBe('1.172.1');
    expect(pkg.dependencies?.['@tanstack/react-start']).not.toBe('1.168.0');
    expect(lock.packages?.['node_modules/@tanstack/react-start']?.version).toBe('1.170.3');
    expect(lock.packages?.['node_modules/@tanstack/react-router']?.version).toBe('1.172.1');
    expect(installedVersion('@tanstack/react-start')).toBe('1.170.3');
    expect(installedVersion('@tanstack/react-router')).toBe('1.172.1');
  });

  it('raises Vite to a release that satisfies Start Vite 8', () => {
    const pkg = readJson('package.json') as {
      dependencies?: Record<string, string>;
    };
    const lock = readJson('package-lock.json') as {
      packages?: Record<string, { version?: string }>;
    };

    expect(pkg.dependencies?.vite).toMatch(/^\^?8\./);
    expect(satisfiesMinimum(lock.packages?.['node_modules/vite']?.version ?? '', '8.0.0')).toBe(
      true,
    );
    expect(satisfiesMinimum(installedVersion('vite'), '8.0.0')).toBe(true);
  });

  it('raises Node to the Start requirement and prefers Node 24 LTS', () => {
    const pkg = readJson('package.json') as {
      engines?: { node?: string };
    };

    expect(pkg.engines?.node).toBe('>=22.12.0');
    expect(readRepoFile('.nvmrc').trim()).toBe('24');
  });

  it('uses the Start stable validator API and keeps CSRF middleware', () => {
    const functionSource = collectFiles(join(repoRoot, 'src/functions'))
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const routeSource = collectFiles(join(repoRoot, 'src/routes'))
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');

    expect(functionSource).toMatch(/\.validator\(/);
    expect(functionSource).not.toMatch(/\.inputValidator\(/);
    expect(routeSource).toMatch(/createCsrfMiddleware/);
  });

  it('lets the Start Vite plugin resolve Zod 4 instead of the old Zod 3 override', () => {
    const nestedPath = 'node_modules/@tanstack/start-plugin-core/node_modules/zod/package.json';
    const resolved = existsSync(join(repoRoot, nestedPath))
      ? ((readJson(nestedPath) as { version?: string }).version ?? '')
      : ((readJson('node_modules/zod/package.json') as { version?: string }).version ?? '');

    expect(satisfiesMinimum(resolved, '4.0.0')).toBe(true);
  });

  it('does not adopt Vite+, rewrite hosting, or enable Dependabot', () => {
    const pkg = readJson('package.json') as {
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(pkg.devDependencies?.['vite-plus']).toBeUndefined();
    expect(pkg.dependencies?.['vite-plus']).toBeUndefined();
    expect(existsSync(join(repoRoot, '.github/dependabot.yml'))).toBe(false);
    expect(readRepoFile('package.json')).not.toMatch(/vite-plus|vitest\/browser/);
    expect(readRepoFile('wrangler.jsonc')).toMatch(/@tanstack\/react-start\/server-entry/);
  });
});
