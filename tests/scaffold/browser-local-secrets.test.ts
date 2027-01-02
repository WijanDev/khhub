import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';
import { fillMissingBrowserSecrets } from '../browser/local-secrets';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('browser test local secrets', () => {
  it('fills empty auth and bootstrap values without keeping committed secrets', () => {
    const filled = fillMissingBrowserSecrets(
      ['AUTH_SECRET=', 'BOOTSTRAP_ADMIN_EMAIL=', 'BOOTSTRAP_ADMIN_PASSWORD='].join('\n'),
      {
        authSecret: 'a'.repeat(32),
        email: 'browser-admin@khhub.test',
        password: 'generated-browser-pass',
      },
    );

    expect(filled).toMatch(/^AUTH_SECRET=a{32}$/m);
    expect(filled).toMatch(/^BOOTSTRAP_ADMIN_EMAIL=browser-admin@khhub\.test$/m);
    expect(filled).toMatch(/^BOOTSTRAP_ADMIN_PASSWORD=generated-browser-pass$/m);
  });

  it('keeps existing local bootstrap credentials', () => {
    const filled = fillMissingBrowserSecrets(
      [
        'AUTH_SECRET=existing-secret-value-32chars!!!',
        'BOOTSTRAP_ADMIN_EMAIL=admin@khhub.local',
        'BOOTSTRAP_ADMIN_PASSWORD=local-admin-pass-85',
      ].join('\n'),
      {
        authSecret: 'b'.repeat(32),
        email: 'browser-admin@khhub.test',
        password: 'generated-browser-pass',
      },
    );

    expect(filled).toMatch(/^AUTH_SECRET=existing-secret-value-32chars!!!$/m);
    expect(filled).toMatch(/^BOOTSTRAP_ADMIN_EMAIL=admin@khhub\.local$/m);
    expect(filled).toMatch(/^BOOTSTRAP_ADMIN_PASSWORD=local-admin-pass-85$/m);
  });

  it('prepares a local admin for browser tests without committing bootstrap secrets', () => {
    const globalSetup = readFileSync(join(repoRoot, 'tests/browser/global-setup.ts'), 'utf8');
    const example = readFileSync(join(repoRoot, '.dev.vars.example'), 'utf8');

    expect(globalSetup).toMatch(/fillMissingBrowserSecrets/);
    expect(globalSetup).toMatch(/bootstrapFirstAdmin/);
    expect(example).toMatch(/^BOOTSTRAP_ADMIN_EMAIL=$/m);
    expect(example).toMatch(/^BOOTSTRAP_ADMIN_PASSWORD=$/m);
  });
});
