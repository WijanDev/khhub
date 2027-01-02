import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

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

function markdownFiles(relativeDir: string): string[] {
  return collectFiles(join(repoRoot, relativeDir)).filter((file) => file.endsWith('.md'));
}

function currentStateDocs(): Array<{ path: string; text: string }> {
  const files = [
    join(repoRoot, 'docs/docs.md'),
    ...markdownFiles('docs/stack'),
    ...markdownFiles('docs/architecture'),
    ...markdownFiles('docs/features'),
    ...markdownFiles('docs/use-cases'),
  ];

  return files.map((file) => ({
    path: relative(repoRoot, file).replaceAll('\\', '/'),
    text: readFileSync(file, 'utf8'),
  }));
}

const forbiddenRunningProduct = [
  /apps\/api/,
  /apps\/web/,
  /packages\/shared/,
  /@khhub\/shared/,
  /localhost:5173/,
  /localhost:8787/,
  /port 5173/,
  /port 8787/,
  /api\.khhub\.app/,
];

const goneStatement =
  /gone|removed|deleted|no longer|leftover|stale|not the running|not current|old `apps\/`|old tree/i;

describe('KH-030 rewrite docs for the unified Start app', () => {
  it('describes one local TanStack Start app on port 3000 in docs/docs.md', () => {
    const docs = readRepoFile('docs/docs.md');

    expect(docs).toMatch(/one local TanStack Start app/i);
    expect(docs).toMatch(/localhost:3000|port 3000/);
    expect(docs).toMatch(/server functions/i);
    expect(docs).toMatch(/server routes/i);
    expect(docs).not.toMatch(/two-origin Hono plus Start monorepo/i);
    expect(docs).not.toMatch(/REST APIs for users/);
    expect(docs).not.toMatch(/HTTP surface, CORS, RPC typing/);
    expect(docs).not.toMatch(/remaining unification docs rewrite stays on KH-030/i);
  });

  it('describes the Start Worker, file routes, server functions, and root src paths in stack and architecture docs', () => {
    const stackAndArchitecture = [
      ...markdownFiles('docs/stack'),
      ...markdownFiles('docs/architecture'),
    ]
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');

    expect(stackAndArchitecture).toMatch(/Start Worker|TanStack Start/);
    expect(stackAndArchitecture).toMatch(/file routes|file-based routing/i);
    expect(stackAndArchitecture).toMatch(/server functions/i);
    expect(stackAndArchitecture).toMatch(/server routes/i);
    expect(stackAndArchitecture).toMatch(/wrangler\.jsonc/);
    expect(stackAndArchitecture).toMatch(/src\/functions/);
    expect(stackAndArchitecture).toMatch(/src\/routes/);
    expect(stackAndArchitecture).toMatch(/src\/server/);
    expect(readRepoFile('docs/stack/back.md')).toMatch(/src\/server/);
    expect(readRepoFile('docs/stack/front.md')).toMatch(/port 3000|localhost:3000/);
    expect(readRepoFile('docs/architecture/api.md')).toMatch(/server functions/i);
    expect(readRepoFile('docs/architecture/api.md')).not.toMatch(/CORS/);
  });

  it('does not present the deleted two-origin tree as the running product in current-state docs', () => {
    const docs = currentStateDocs();
    expect(docs.length).toBeGreaterThan(0);

    for (const file of docs) {
      for (const pattern of forbiddenRunningProduct) {
        expect(file.text, `${file.path} still presents ${pattern}`).not.toMatch(pattern);
      }

      if (/\bHono\b/.test(file.text)) {
        expect(
          file.text,
          `${file.path} mentions Hono without saying it is gone or leftover`
        ).toMatch(goneStatement);
      }
    }
  });

  it('points feature docs at root src and tests paths', () => {
    const features = markdownFiles('docs/features');
    expect(features.length).toBeGreaterThan(0);

    const combined = features.map((file) => readFileSync(file, 'utf8')).join('\n');
    expect(combined).toMatch(/src\//);
    expect(combined).toMatch(/src\/functions\//);
    expect(combined).toMatch(/src\/routes\//);
    expect(combined).toMatch(/src\/server\//);
    expect(combined).toMatch(/tests\//);

    for (const file of features) {
      const text = readFileSync(file, 'utf8');
      const relativePath = relative(repoRoot, file).replaceAll('\\', '/');
      expect(text, `${relativePath} still links deleted apps/ files`).not.toMatch(
        /\]\([^)]*apps\//
      );
      expect(text, `${relativePath} still names deleted apps/ paths`).not.toMatch(
        /apps\/(api|web)/
      );
    }
  });

  it('keeps the README local development runbook on port 3000', () => {
    const readme = readRepoFile('README.md');

    expect(readme).toMatch(/npm install/);
    expect(readme).toMatch(/npm run db:migrate/);
    expect(readme).toMatch(/npm run dev/);
    expect(readme).toMatch(/localhost:3000|port 3000/);
    expect(readme).not.toMatch(/localhost:5173/);
    expect(readme).not.toMatch(/localhost:8787/);
  });

  it('keeps the existing KH-13 runbook assertions', () => {
    const docs = [
      'README.md',
      'AGENTS.md',
      'docs/docs.md',
      'docs/stack/infra.md',
      'docs/stack/database.md',
      'docs/stack/monorepo.md',
    ]
      .map((path) => readRepoFile(path))
      .join('\n');

    expect(docs).toMatch(/\.wrangler/);
    expect(docs).toMatch(/khhub-start-db/);
    expect(docs).toMatch(/localhost:3000|port 3000/);
    expect(docs).not.toMatch(/localhost:5173/);
    expect(docs).not.toMatch(/localhost:8787/);
    expect(docs).not.toMatch(/port 5173/);
    expect(docs).not.toMatch(/port 8787/);
  });

  it('keeps the Start server-function and server-route boundary', () => {
    expect(readRepoFile('src/features/public/presentation/pages/home.tsx')).toMatch(
      /from ['"]@\/functions\/hello['"]/
    );
    expect(readRepoFile('src/shared/infrastructure/lib/queries/users.ts')).toMatch(
      /from ['"]@\/functions\//
    );
    expect(readRepoFile('src/shared/infrastructure/lib/queries/tenants.ts')).toMatch(
      /from ['"]@\/functions\//
    );
    expect(existsSync(join(repoRoot, 'src/routes/api/auth/$.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/api/storage'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/health.ts'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/health.ts'))).toBe(false);
    expect(readRepoFile('src/functions/admin.ts')).not.toMatch(/userTenants|tenant membership/i);
    expect(readRepoFile('package.json')).toMatch(/"@tanstack\/react-start": "1\.170\.3"/);
  });

  it('does not add hosting, membership, storage UI, or a product authorization change', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as { scripts?: Record<string, string> };

    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(existsSync(join(repoRoot, 'src/features/storage'))).toBe(false);
    expect(readRepoFile('src/functions/admin.ts')).not.toMatch(/userTenants|tenant membership/i);
    expect(readRepoFile('wrangler.jsonc')).not.toMatch(/khhub\.app/);
    expect(readRepoFile('src/features/public/presentation/pages/about.tsx')).not.toMatch(/Hono/);
  });

  it('leaves historical evidence outside the current-state docs scan', () => {
    const scanned = currentStateDocs().map((file) => file.path);
    expect(scanned.every((path) => path.startsWith('docs/'))).toBe(true);
    expect(scanned.some((path) => path.startsWith('evidence/'))).toBe(false);
    expect(scanned.some((path) => path.startsWith('roadmap/done/'))).toBe(false);
  });

  it('documents session, ban, admin, and ownership checks on the Start boundary', () => {
    const security = [
      readRepoFile('docs/architecture/security.md'),
      readRepoFile('docs/architecture/auth.md'),
      readRepoFile('docs/stack/auth.md'),
    ].join('\n');

    expect(security).toMatch(/session/i);
    expect(security).toMatch(/banned/i);
    expect(security).toMatch(/admin/i);
    expect(security).toMatch(/owner/i);
    expect(security).toMatch(/server functions/i);
    expect(security).toMatch(/storage/i);
  });
});
