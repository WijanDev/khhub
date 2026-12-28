import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function stripJsonc(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

type WranglerConfig = {
  send_email?: Array<{ name?: string; remote?: boolean }>;
  d1_databases?: Array<{ binding?: string; remote?: boolean }>;
  kv_namespaces?: Array<{ binding?: string; remote?: boolean }>;
  r2_buckets?: Array<{ binding?: string; remote?: boolean }>;
};

describe('local npm run dev remote EMAIL binding', () => {
  it('enables development remote only on the Plugin 2 EMAIL binding', () => {
    const cloudflareConfig = readRepoFile('cloudflare.config.ts');

    expect(cloudflareConfig).toMatch(
      /EMAIL:\s*bindings\.sendEmail\(\s*\{\s*dev:\s*\{\s*remote:\s*true\s*\}\s*\}\s*\)/,
    );
    expect(cloudflareConfig).toMatch(/DB:\s*bindings\.d1\(/);
    expect(cloudflareConfig).toMatch(/CACHE:\s*bindings\.kv\(/);
    expect(cloudflareConfig).toMatch(/STORAGE:\s*bindings\.r2\(/);
    expect(cloudflareConfig).not.toMatch(/bindings\.d1\([\s\S]*?remote:\s*true/);
    expect(cloudflareConfig).not.toMatch(/bindings\.kv\([\s\S]*?remote:\s*true/);
    expect(cloudflareConfig).not.toMatch(/bindings\.r2\([\s\S]*?remote:\s*true/);
  });

  it('aligns wrangler.jsonc so EMAIL is remote and D1, KV, and R2 stay local', () => {
    const wrangler = JSON.parse(stripJsonc(readRepoFile('wrangler.jsonc'))) as WranglerConfig;
    const email = wrangler.send_email?.find((binding) => binding.name === 'EMAIL');

    expect(email).toEqual({ name: 'EMAIL', remote: true });
    expect(wrangler.d1_databases?.every((database) => database.remote !== true)).toBe(true);
    expect(wrangler.kv_namespaces?.every((namespace) => namespace.remote !== true)).toBe(true);
    expect(wrangler.r2_buckets?.every((bucket) => bucket.remote !== true)).toBe(true);
    expect(wrangler.d1_databases?.some((database) => database.binding === 'DB')).toBe(true);
    expect(wrangler.kv_namespaces?.some((namespace) => namespace.binding === 'CACHE')).toBe(true);
    expect(wrangler.r2_buckets?.some((bucket) => bucket.binding === 'STORAGE')).toBe(true);
  });

  it('keeps npm test and CI from starting the remote EMAIL proxy', () => {
    const globalSetup = readRepoFile('tests/browser/global-setup.ts');
    const viteConfig = readRepoFile('vite.config.ts');

    expect(globalSetup).toMatch(/KH_HUB_DISABLE_REMOTE_BINDINGS/);
    expect(viteConfig).toMatch(/remoteBindings/);
    expect(viteConfig).toMatch(/KH_HUB_DISABLE_REMOTE_BINDINGS/);
  });

  it('documents cf login, the onboarded khhub.app domain, and that remote sends real mail', () => {
    const docs = [
      readRepoFile('docs/stack/email.md'),
      readRepoFile('docs/features/email/providers.md'),
      readRepoFile('docs/stack/infra.md'),
      readRepoFile('docs/stack/front.md'),
    ].join('\n');

    expect(docs).toMatch(/cf auth login/);
    expect(docs).toMatch(/CLOUDFLARE_API_TOKEN/);
    expect(docs).toMatch(/khhub\.app/);
    expect(docs).toMatch(/onboard/i);
    expect(docs).toMatch(/real mail|sends real|real email/i);
    expect(docs).toMatch(/D1/);
    expect(docs).toMatch(/KV/);
    expect(docs).toMatch(/R2/);
    expect(docs).toMatch(/cache/i);
    expect(docs).toMatch(/local/i);
    expect(docs).not.toMatch(/KH-64/);
  });
});
