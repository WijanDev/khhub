import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('db:studio needs @libsql/client after npm i', () => {
  it('declares @libsql/client as a development dependency and does not add better-sqlite3', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(pkg.devDependencies?.['@libsql/client']).toBeTruthy();
    expect(pkg.dependencies?.['@libsql/client']).toBeUndefined();
    expect(pkg.dependencies?.['better-sqlite3']).toBeUndefined();
    expect(pkg.devDependencies?.['better-sqlite3']).toBeUndefined();
    expect(readRepoFile('package.json')).not.toMatch(/better-sqlite3/);
  });

  it('keeps db:migrate and db:migrate:start on Wrangler raw SQL', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      scripts?: Record<string, string>;
    };

    expect(pkg.scripts?.['db:migrate']).toBe(
      'wrangler d1 migrations apply khhub-start-db --local',
    );
    expect(pkg.scripts?.['db:migrate:start']).toBe(
      'wrangler d1 migrations apply khhub-start-db --local',
    );
    expect(pkg.scripts?.['db:studio']).toBe('drizzle-kit studio');
  });

  it('installs @libsql/client into node_modules', () => {
    expect(existsSync(join(repoRoot, 'node_modules/@libsql/client/package.json'))).toBe(
      true,
    );
    expect(existsSync(join(repoRoot, 'node_modules/better-sqlite3'))).toBe(false);
  });

  it('documents that db:studio needs @libsql/client and migrations stay Wrangler SQL', () => {
    const implicated = [
      'docs/stack/database.md',
      'docs/stack/monorepo.md',
      'docs/stack/back.md',
    ]
      .map((path) => readRepoFile(path))
      .join('\n');

    expect(implicated).toMatch(/@libsql\/client/);
    expect(implicated).toMatch(/db:studio/);
    expect(implicated).toMatch(/npm i|npm install/);
    expect(implicated).toMatch(/wrangler d1 migrations apply khhub-start-db --local/);
    expect(readRepoFile('docs/stack/database.md')).toMatch(/@libsql\/client/);
    expect(readRepoFile('docs/stack/monorepo.md')).toMatch(/@libsql\/client/);
    expect(readRepoFile('docs/stack/back.md')).toMatch(/@libsql\/client/);
  });

  it('does not put this ticket key in docs/', () => {
    const docsRoot = join(repoRoot, 'docs');
    const files: string[] = [];

    function collect(dir: string) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const fullPath = join(dir, entry.name);
        if (entry.isDirectory()) {
          collect(fullPath);
        } else if (entry.name.endsWith('.md')) {
          files.push(fullPath);
        }
      }
    }

    collect(docsRoot);
    const docs = files.map((file) => readFileSync(file, 'utf8')).join('\n');
    expect(docs).not.toMatch(/KH-63/);
  });
});
