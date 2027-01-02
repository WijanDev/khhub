import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BrowserCommand } from 'vite-plus/test/node';

const localAppOrigin = 'http://localhost:3000';
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

export type LocalAppVisit = {
  url: string;
  status: number;
  bodyText: string;
  screenshotBase64: string;
};

export type LocalAppRequest = {
  path: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

export type LocalAppResponse = {
  status: number;
  bodyText: string;
};

export const requestLocalApp: BrowserCommand<[LocalAppRequest], LocalAppResponse> = async (
  _ctx,
  request,
) => {
  const method = request.method ?? 'GET';
  const response = await fetch(new URL(request.path, localAppOrigin), {
    method,
    headers: {
      'Sec-Fetch-Site': 'same-origin',
      Origin: localAppOrigin,
      Referer: `${localAppOrigin}/`,
      ...request.headers,
    },
    redirect: 'manual',
    body: request.body,
    signal: AbortSignal.timeout(20_000),
  });

  return {
    status: response.status,
    bodyText: await response.text(),
  };
};

export type PublicHeaderFit = {
  language: string;
  innerWidth: number;
  scrollWidth: number;
  overflow: number;
  clippedLabels: string[];
};

export const measurePublicHeaderFit: BrowserCommand<[string], PublicHeaderFit> = async (
  ctx,
  language,
) => {
  if (ctx.provider.name !== 'playwright') {
    throw new Error(
      `measurePublicHeaderFit requires the Playwright provider, got ${ctx.provider.name}`,
    );
  }

  const page = await ctx.context.newPage();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(new URL('/', localAppOrigin).toString(), {
      waitUntil: 'load',
      timeout: 30_000,
    });
    await page.evaluate((code) => {
      localStorage.setItem('khhub-language', code);
    }, language);
    await page.reload({ waitUntil: 'load', timeout: 30_000 });
    const expectedSignIn =
      language === 'en' ? 'Sign in' : language === 'ca' ? 'Iniciar sessió' : 'Iniciar sesión';
    await page.waitForFunction(
      (label) => document.querySelector('header')?.innerText.includes(label) ?? false,
      expectedSignIn,
      { timeout: 15_000 },
    );

    return await page.evaluate((code) => {
      const header = document.querySelector('header');
      const clippedLabels = [...(header?.querySelectorAll('a, button') ?? [])]
        .map((element) => {
          const rect = element.getBoundingClientRect();
          const text = (element.textContent || '').trim() || element.getAttribute('aria-label') || '';
          const clipped = rect.right > window.innerWidth + 0.5 || rect.left < -0.5;
          return clipped ? text || '(unlabeled control)' : '';
        })
        .filter(Boolean);

      return {
        language: code,
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        clippedLabels,
      };
    }, language);
  } finally {
    await page.close();
  }
};

export type UsersListFit = {
  language: string;
  innerWidth: number;
  scrollWidth: number;
  overflow: number;
  clippedLabels: string[];
};

function executeLocalD1(sql: string): void {
  execFileSync(
    'npx',
    ['wrangler', 'd1', 'execute', 'khhub-start-db', '--local', '--command', sql],
    { cwd: repoRoot, stdio: 'pipe' },
  );
}

function ensureFakeCongregationLogin(stamp: number): { email: string } {
  const userId = `fake-browser-login-${stamp}`;
  const email = `fake.browser.login.${stamp}@example.test`;
  const now = Math.floor(Date.now() / 1000);
  executeLocalD1(
    `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
     VALUES ('${userId}', 'Fake Browser Login', '${email}', 1, 'user', 0, ${now}, ${now})`,
  );
  executeLocalD1(
    `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder)
     SELECT 'fake-ut-acme-${stamp}', '${userId}', id, 'member', 0 FROM tenants WHERE slug = 'acme'`,
  );
  return { email };
}

function readDevVar(name: string): string {
  const contents = readFileSync(join(repoRoot, '.dev.vars'), 'utf8');
  const match = contents.match(new RegExp(`^${name}=(.*)$`, 'm'));
  const value = match?.[1]?.trim();
  if (!value) {
    throw new Error(`${name} is missing from local .dev.vars`);
  }
  return value;
}

function expectedUsersLabels(language: string): {
  title: string;
  verified: string;
  role: string;
  ban: string;
} {
  if (language === 'en') {
    return { title: 'Users', verified: 'Verified', role: 'admin', ban: 'Ban' };
  }
  if (language === 'ca') {
    return { title: 'Usuaris', verified: 'Verificat', role: 'administrador', ban: 'Bandejar' };
  }
  return { title: 'Usuarios', verified: 'Verificado', role: 'administrador', ban: 'Banear' };
}

export const measureUsersListFit: BrowserCommand<[string], UsersListFit> = async (ctx, language) => {
  if (ctx.provider.name !== 'playwright') {
    throw new Error(`measureUsersListFit requires the Playwright provider, got ${ctx.provider.name}`);
  }

  const labels = expectedUsersLabels(language);
  const page = await ctx.context.newPage();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(new URL('/auth/signin', localAppOrigin).toString(), {
      waitUntil: 'networkidle',
      timeout: 30_000,
    });
    if (!/\/app\//.test(page.url())) {
      await page.locator('#email').waitFor({ timeout: 15_000 });
      await page.fill('#email', readDevVar('BOOTSTRAP_ADMIN_EMAIL'));
      await page.fill('#password', readDevVar('BOOTSTRAP_ADMIN_PASSWORD'));
      await Promise.all([
        page.waitForURL(/\/app\//, { timeout: 20_000 }),
        page.click('button[type="submit"]'),
      ]);
    }
    await page.evaluate((code) => {
      localStorage.setItem('khhub-language', code);
    }, language);
    await page.goto(new URL('/app/users', localAppOrigin).toString(), {
      waitUntil: 'networkidle',
      timeout: 30_000,
    });
    await page.waitForFunction(
      ({ title, verified, role, ban }) => {
        const text = document.body.innerText;
        return text.includes(title) && text.includes(verified) && text.includes(role) && text.includes(ban);
      },
      labels,
      { timeout: 15_000 },
    );

    return await page.evaluate((code) => {
      const isClipped = (element: Element) => {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
          return false;
        }
        if (element.scrollWidth > element.clientWidth + 1) {
          return true;
        }
        if (rect.right > window.innerWidth + 0.5 || rect.left < -0.5) {
          return true;
        }
        const card = element.closest('[data-slot="card"]');
        if (card) {
          const cardRect = card.getBoundingClientRect();
          if (rect.right > cardRect.right + 0.5 || rect.left < cardRect.left - 0.5) {
            return true;
          }
        }
        return false;
      };

      const clippedLabels = [
        ...document.querySelectorAll('main h1, main p, main span, main button, main a'),
      ]
        .map((element) => {
          const text =
            (element.textContent || '').trim() ||
            element.getAttribute('title') ||
            element.getAttribute('aria-label') ||
            '';
          return isClipped(element) ? text || '(unlabeled control)' : '';
        })
        .filter(Boolean);

      return {
        language: code,
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        clippedLabels,
      };
    }, language);
  } finally {
    await page.close();
  }
};

export const exercisePublishersFlow: BrowserCommand<[], LocalAppVisit> = async (ctx) => {
  if (ctx.provider.name !== 'playwright') {
    throw new Error(`exercisePublishersFlow requires the Playwright provider, got ${ctx.provider.name}`);
  }

  const page = await ctx.context.newPage();
  try {
    await page.goto(new URL('/auth/signin', localAppOrigin).toString(), {
      waitUntil: 'networkidle',
      timeout: 30_000,
    });
    if (!/\/app\//.test(page.url())) {
      await page.locator('#email').waitFor({ timeout: 15_000 });
      await page.fill('#email', readDevVar('BOOTSTRAP_ADMIN_EMAIL'));
      await page.fill('#password', readDevVar('BOOTSTRAP_ADMIN_PASSWORD'));
      await Promise.all([
        page.waitForURL(/\/app\//, { timeout: 20_000 }),
        page.click('button[type="submit"]'),
      ]);
    }
    await page.goto(new URL('/app/publishers', localAppOrigin).toString(), {
      waitUntil: 'networkidle',
      timeout: 30_000,
    });
    await page.locator('#publisher-display-name').waitFor({ timeout: 15_000 });
    const stamp = Date.now();
    const fakeLogin = ensureFakeCongregationLogin(stamp);
    await page.reload({ waitUntil: 'networkidle', timeout: 30_000 });
    await page.locator('#publisher-display-name').waitFor({ timeout: 15_000 });
    const congregationSelect = page.locator('#publisher-tenant');
    if (await congregationSelect.count()) {
      await congregationSelect.selectOption({ label: 'Acme Corp' });
      await page.locator('#publisher-display-name').waitFor({ timeout: 15_000 });
    }
    const createdName = `Fake Browser Publisher ${stamp}`;
    const editedName = `${createdName} Edited`;
    await page.fill('#publisher-display-name', createdName);
    await page.click('button[type="submit"]');
    await page.waitForFunction(
      (name) => document.body.innerText.includes(name),
      createdName,
      { timeout: 15_000 },
    );
    const createdCard = page.locator('div.rounded-lg', { hasText: createdName }).first();
    await createdCard.getByRole('button', { name: /edit|editar/i }).click();
    await page.fill('#publisher-display-name', editedName);
    await page.click('button[type="submit"]');
    await page.waitForFunction(
      (name) => document.body.innerText.includes(name),
      editedName,
      { timeout: 15_000 },
    );
    const editedCard = page.locator('div.rounded-lg', { hasText: editedName }).first();
    await editedCard.getByRole('button', { name: /mark inactive|marcar inactivo|marca inactiu/i }).click();
    await page.waitForFunction(
      (name) => {
        const card = [...document.querySelectorAll('div.rounded-lg')].find((element) =>
          (element.textContent || '').includes(name),
        );
        return Boolean(card && /inactive|inactivo|inactiu/i.test(card.textContent || ''));
      },
      editedName,
      { timeout: 15_000 },
    );
    const loginSelect = editedCard.locator('select').first();
    await loginSelect.waitFor({ timeout: 15_000 });
    const loginValue = await loginSelect.locator(`option:has-text("${fakeLogin.email}")`).getAttribute('value');
    if (!loginValue) {
      throw new Error('No same-congregation login was available to link');
    }
    await loginSelect.selectOption(loginValue);
    await editedCard.getByRole('button', { name: /^(link|vincular|vincula)$/i }).click();
    await page.waitForFunction(
      (name) => {
        const card = [...document.querySelectorAll('div.rounded-lg')].find((element) =>
          (element.textContent || '').includes(name),
        );
        return Boolean(
          card &&
            /login linked|acceso vinculado|accés vinculat|inicio de sesión vinculado|inici de sessió vinculat/i.test(
              card.textContent || '',
            ),
        );
      },
      editedName,
      { timeout: 15_000 },
    );
    const screenshot = await page.screenshot({ encoding: 'base64', fullPage: true });
    return {
      url: page.url(),
      status: 200,
      bodyText: (await page.locator('body').innerText()).trim(),
      screenshotBase64: typeof screenshot === 'string' ? screenshot : screenshot.toString('base64'),
    };
  } finally {
    await page.close();
    await ctx.context.clearCookies();
  }
};

export const openLocalApp: BrowserCommand<[string], LocalAppVisit> = async (ctx, path) => {
  if (ctx.provider.name !== 'playwright') {
    throw new Error(`openLocalApp requires the Playwright provider, got ${ctx.provider.name}`);
  }

  const page = await ctx.context.newPage();
  try {
    const target = new URL(path, localAppOrigin).toString();
    const response = await page.goto(target, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForFunction(() => document.body.innerText.trim().length > 0, undefined, {
      timeout: 15_000,
    });
    if (path.startsWith('/auth/invite')) {
      await page.waitForFunction(
        () =>
          !/Comprobando esta invitación|Checking this invitation|Comprovant aquesta invitació/.test(
            document.body.innerText,
          ),
        undefined,
        { timeout: 15_000 },
      );
    }
    const screenshot = await page.screenshot({ encoding: 'base64', fullPage: true });
    return {
      url: page.url(),
      status: response?.status() ?? 0,
      bodyText: (await page.locator('body').innerText()).trim(),
      screenshotBase64: typeof screenshot === 'string' ? screenshot : screenshot.toString('base64'),
    };
  } finally {
    await page.close();
  }
};
