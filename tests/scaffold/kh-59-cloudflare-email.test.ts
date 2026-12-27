import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('KH-59 Cloudflare Email Sending', () => {
  it('removes Resend, Mailgun, and Unosend adapters, SDKs, and env keys', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      dependencies?: Record<string, string>;
    };

    expect(pkg.dependencies?.resend).toBeUndefined();
    expect(pkg.dependencies?.['mailgun.js']).toBeUndefined();
    expect(existsSync(join(repoRoot, 'src/server/email/infrastructure/adapters/resend.ts'))).toBe(
      false
    );
    expect(existsSync(join(repoRoot, 'src/server/email/infrastructure/adapters/mailgun.ts'))).toBe(
      false
    );
    expect(existsSync(join(repoRoot, 'src/server/email/infrastructure/adapters/unosend.ts'))).toBe(
      false
    );
    expect(
      existsSync(join(repoRoot, 'src/server/email/infrastructure/adapters/cloudflare.ts'))
    ).toBe(true);

    const envSource = readRepoFile('src/server/env.ts');
    expect(envSource).not.toMatch(/RESEND_API_KEY|MAILGUN_API_KEY|MAILGUN_DOMAIN|UNOSEND_API_KEY/);
    expect(envSource).not.toMatch(/EMAIL_PROVIDER/);
    expect(envSource).toMatch(/EMAIL\?:/);

    const example = readRepoFile('.dev.vars.example');
    expect(example).not.toMatch(/RESEND_API_KEY|MAILGUN_API_KEY|MAILGUN_DOMAIN|UNOSEND_API_KEY/);
    expect(example).not.toMatch(/EMAIL_PROVIDER/);
  });

  it('declares the EMAIL send_email binding in Wrangler and plugin 2 config', () => {
    const wrangler = readRepoFile('wrangler.jsonc');
    const cloudflareConfig = readRepoFile('cloudflare.config.ts');

    expect(wrangler).toMatch(/"send_email"\s*:\s*\[\s*\{\s*"name"\s*:\s*"EMAIL"/);
    expect(wrangler).not.toMatch(/EMAIL_PROVIDER/);
    expect(cloudflareConfig).toMatch(/EMAIL:\s*bindings\.sendEmail\(\)/);
    expect(cloudflareConfig).not.toMatch(/RESEND_API_KEY|MAILGUN_API_KEY|UNOSEND_API_KEY/);
    expect(cloudflareConfig).not.toMatch(/EMAIL_PROVIDER/);
  });

  it('documents Cloudflare Email Sending as the only transactional sender', () => {
    const stack = readRepoFile('docs/stack/email.md');
    const providers = readRepoFile('docs/features/email/providers.md');

    expect(stack).toMatch(/Cloudflare Email Sending/);
    expect(stack).toMatch(/EMAIL/);
    expect(stack).not.toMatch(/Resend|Mailgun|Unosend/);
    expect(providers).toMatch(/Cloudflare Email Sending/);
    expect(providers).not.toMatch(/Resend|Mailgun|Unosend/);
  });
});
