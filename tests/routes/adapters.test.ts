import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('KH-024 thin route adapters', () => {
  it('wires public, auth, and app layouts from feature components', () => {
    expect(readRepoFile('src/routes/_public.tsx')).toMatch(/PublicLayout/);
    expect(readRepoFile('src/routes/auth.tsx')).toMatch(/AuthLayout/);
    expect(readRepoFile('src/routes/auth.tsx')).toMatch(/authLoader|beforeLoad/);
    expect(readRepoFile('src/routes/app.tsx')).toMatch(/AppLayout/);
    expect(readRepoFile('src/routes/app.tsx')).toMatch(/appLoader|beforeLoad/);
  });

  it('renders feature pages from leaf and child routes', () => {
    expect(readRepoFile('src/routes/_public.index.tsx')).toMatch(/HomePage/);
    expect(readRepoFile('src/routes/_public.about.tsx')).toMatch(/AboutPage/);
    expect(readRepoFile('src/routes/auth.signin.tsx')).toMatch(/SignInPage/);
    expect(readRepoFile('src/routes/auth.signup.tsx')).toMatch(/SignUpPage/);
    expect(readRepoFile('src/routes/auth.invite.tsx')).toMatch(/InviteAcceptPage/);
    expect(readRepoFile('src/routes/auth.forgot-password.tsx')).toMatch(/ForgotPasswordPage/);
    expect(readRepoFile('src/routes/auth.reset-password.tsx')).toMatch(/ResetPasswordPage/);
    expect(readRepoFile('src/routes/auth.verify-email.tsx')).toMatch(/VerifyEmailPage/);
    expect(readRepoFile('src/routes/app.dashboard.tsx')).toMatch(/DashboardPage/);
    expect(readRepoFile('src/routes/app.users.tsx')).toMatch(/UsersListPage/);
    expect(readRepoFile('src/routes/app.invitations.tsx')).toMatch(/InvitationsPage/);
    expect(readRepoFile('src/routes/app.tenants.tsx')).toMatch(/TenantsListPage/);
    expect(readRepoFile('src/routes/app.congregation.tsx')).toMatch(/CongregationAccessPage/);
    expect(readRepoFile('src/routes/app.publishers.tsx')).toMatch(/PublishersPage/);
    expect(readRepoFile('src/routes/app.settings.tsx')).toMatch(/SettingsPage/);
  });

  it('names no-slash URLs on users, tenants, and settings file routes', () => {
    expect(readRepoFile('src/routes/app.users.tsx')).toMatch(/createFileRoute\(\s*['"]\/app\/users['"]/);
    expect(readRepoFile('src/routes/app.tenants.tsx')).toMatch(/createFileRoute\(\s*['"]\/app\/tenants['"]/);
    expect(readRepoFile('src/routes/app.settings.tsx')).toMatch(/createFileRoute\(\s*['"]\/app\/settings['"]/);
    expect(readRepoFile('src/routes/app.users.tsx')).not.toMatch(/\/app\/users\//);
    expect(readRepoFile('src/routes/app.tenants.tsx')).not.toMatch(/\/app\/tenants\//);
    expect(readRepoFile('src/routes/app.settings.tsx')).not.toMatch(/\/app\/settings\//);
  });

  it('redirects /app to /app/dashboard from the app index route', () => {
    const source = readRepoFile('src/routes/app.index.tsx');
    expect(source).toMatch(/createFileRoute\(\s*['"]\/app\/['"]/);
    expect(source).toMatch(/\/app\/dashboard/);
    expect(source).toMatch(/redirect/);
  });

  it('validates reset-password and verify-email search params on the adapters', () => {
    expect(readRepoFile('src/routes/auth.reset-password.tsx')).toMatch(/validateSearch/);
    expect(readRepoFile('src/routes/auth.verify-email.tsx')).toMatch(/validateSearch/);
  });

  it('keeps the /app header in root chrome', () => {
    const rootRoute = readRepoFile('src/routes/__root.tsx');
    const chrome = readRepoFile('src/shared/presentation/routing/root.tsx');
    expect(rootRoute).toMatch(/RootDocument|RootChrome|from ['"]@\/shared\/presentation\/routing\/root['"]/);
    expect(chrome).toMatch(/\/app/);
    expect(chrome).toMatch(/AppHeader/);
  });
});
