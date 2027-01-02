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
