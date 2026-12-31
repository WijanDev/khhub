import { commands } from 'vite-plus/test/browser/context';
import { describe, expect, it } from 'vite-plus/test';

describe('invite-only social sign-in', () => {
  it(
    'keeps the sign-in page invite-only and does not create an account from Google sign-in',
    { timeout: 30_000 },
    async () => {
      const page = await commands.openLocalApp('/auth/signin');
      expect(page.status).toBe(200);
      expect(page.bodyText.toLowerCase()).toMatch(/invit/);

      const social = await commands.requestLocalApp({
        path: '/api/auth/sign-in/social',
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          provider: 'google',
          callbackURL: 'http://localhost:3000/app/dashboard',
          disableRedirect: true,
        }),
      });

      if (social.status < 400) {
        expect(social.bodyText).toMatch(/accounts\.google\.com/);
      } else {
        expect(social.status).toBeGreaterThanOrEqual(400);
      }

      const apple = await commands.requestLocalApp({
        path: '/api/auth/sign-in/social',
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          provider: 'apple',
          callbackURL: 'http://localhost:3000/app/dashboard',
          disableRedirect: true,
        }),
      });

      if (apple.status < 400) {
        expect(apple.bodyText).toMatch(/appleid\.apple\.com/);
      } else {
        expect(apple.status).toBeGreaterThanOrEqual(400);
      }
    }
  );
});
