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

describe('KH-32 wire Vitest browser evidence after Vite+', () => {
  it('installs Playwright as the Vitest browser provider and keeps Node 26', () => {
    const pkg = readJson('package.json') as {
      engines?: { node?: string };
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };
    const manifest = readRepoFile('package.json');

    expect(pkg.engines?.node).toBe('>=26.0.0');
    expect(readRepoFile('.nvmrc').trim()).toBe('26');
    expect(pkg.devDependencies?.['vite-plus'] ?? pkg.dependencies?.['vite-plus']).toBeTruthy();
    expect(pkg.devDependencies?.['@vitest/browser-playwright']).toBe('5.1.2');
    expect(pkg.devDependencies?.playwright).toBeTruthy();
    expect(pkg.devDependencies?.['@playwright/test']).toBeUndefined();
    expect(pkg.scripts?.['test:e2e']).toBeUndefined();
    expect(manifest).not.toMatch(/@playwright\/test/);
    expect(existsSync(join(repoRoot, 'playwright.config.ts'))).toBe(false);
    expect(existsSync(join(repoRoot, 'playwright.config.js'))).toBe(false);
  });

  it('keeps browser-mode specs in the Vitest suite with Playwright as the provider', () => {
    const vitestConfig = readRepoFile('vitest.config.ts');
    const browserSpecs = collectFiles(join(repoRoot, 'tests/browser')).filter((file) =>
      /\.(test|spec)\.(ts|tsx)$/.test(file)
    );

    expect(vitestConfig).toMatch(/from ['"]vite-plus['"]/);
    expect(vitestConfig).toMatch(/vite-plus\/test\/browser-playwright/);
    expect(vitestConfig).toMatch(/playwright\s*\(/);
    expect(vitestConfig).toMatch(/browser\s*:/);
    expect(vitestConfig).toMatch(/enabled:\s*true/);
    expect(vitestConfig).toMatch(/chromium/);
    expect(vitestConfig).toMatch(/tests\/browser/);
    expect(vitestConfig).toMatch(/include:\s*\[['"]tests\/\*\*/);
    expect(browserSpecs.length).toBeGreaterThan(0);
    expect(browserSpecs.some((file) => readFileSync(file, 'utf8').includes('localhost:3000'))).toBe(
      true
    );
  });

  it('lets CI run the browser suite against the local app without a coverage gate or npm audit', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const pkg = readJson('package.json') as { scripts?: Record<string, string> };

    expect(pkg.scripts?.test).toMatch(/\bvp\b.*\btest\b/);
    expect(pkg.scripts?.['test:coverage']).toMatch(/\bvp\b.*\btest\b/);
    expect(ci).toMatch(/npm ci/);
    expect(ci).toMatch(/npm run test:coverage/);
    expect(ci).toMatch(/playwright install/);
    expect(ci).toMatch(/localhost:3000|npm run dev/);
    expect(ci).toMatch(/node-version: 26/);
    expect(ci).not.toMatch(/coverageThreshold|coverage.?gate|--coverage\.thresholds/i);
    expect(ci).not.toMatch(/npm audit/);
    expect(ci).not.toMatch(/\bvp (test|build|check)\b/);
  });

  it('gitignores raw browser artifacts and does not restore committed evidence folders', () => {
    const gitignore = readRepoFile('.gitignore');
    const capture = readRepoFile('.agents/skills/capture-evidence/SKILL.md');
    const testing = readRepoFile('docs/stack/testing.md');

    expect(gitignore).toMatch(/^evidence\/$/m);
    expect(gitignore).toMatch(/__screenshots__/);
    expect(existsSync(join(repoRoot, 'evidence'))).toBe(false);
    expect(capture).toMatch(/pull request linked to the Linear issue/);
    expect(capture).toMatch(/Vitest browser mode/);
    expect(capture).not.toMatch(/Until then, use the available local tools/);
    expect(testing).toMatch(/Vitest browser mode/);
    expect(testing).toMatch(/Playwright/);
    expect(testing).not.toMatch(/Later browser runner on \[KH-32\]/);
    expect(testing).toMatch(/pull request linked to the Linear issue/);
  });

  it('aligns agent docs with the working browser-mode commands', () => {
    const agents = readRepoFile('AGENTS.md');
    const practices = readRepoFile('.agents/practices.md');
    const workflow = readRepoFile('.agents/workflow.md');
    const docs = readRepoFile('docs/docs.md');

    expect(agents).toMatch(/Vitest browser mode/);
    expect(agents).not.toMatch(/Vitest browser mode stays on \[KH-32\]/);
    expect(practices).toMatch(/Vitest browser mode with the Playwright provider/);
    expect(practices).not.toMatch(/Until KH-32, collect browser evidence/);
    expect(workflow).toMatch(/Vitest browser mode on Vite\+/);
    expect(workflow).not.toMatch(/Browser captures until \[KH-32\]/);
    expect(docs).toMatch(/Vitest browser mode/);
    expect(docs).not.toMatch(/Vitest browser mode stays on \[KH-32\]/);
  });
});
