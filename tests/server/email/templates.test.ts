import { describe, it, expect } from 'vite-plus/test';
import { EmailTemplates } from '../../../src/server/email/application/templates';

const hostileName = `<img src=x onerror=alert(1)>O'Brien & "Co"`;
const hostileUrl = `https://example.com/reset?token=abc" onclick="alert(1)&x=<y>`;

function expectEscapedName(html: string): void {
  expect(html).not.toContain(hostileName);
  expect(html).not.toContain('<img src=x');
  expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  expect(html).toContain('O&#x27;Brien &amp; &quot;Co&quot;');
}

function expectEscapedHref(html: string, rawUrl: string): void {
  expect(html).not.toContain(`href="${rawUrl}"`);
  expect(html).not.toContain('onclick="alert(1)"');
  expect(html).toContain(
    'href="https://example.com/reset?token=abc&quot; onclick=&quot;alert(1)&amp;x=&lt;y&gt;"'
  );
}

describe('EmailTemplates', () => {
  describe('escaping', () => {
    it('escapes HTML-significant characters in password-reset, verification, welcome, and account-deleted names', () => {
      expectEscapedName(
        EmailTemplates.passwordReset(hostileName, 'https://example.com/reset', 'en')
      );
      expectEscapedName(
        EmailTemplates.emailVerification(hostileName, 'https://example.com/verify', 'en')
      );
      expectEscapedName(EmailTemplates.welcome(hostileName, 'https://example.com/login', 'en'));
      expectEscapedName(EmailTemplates.accountDeleted(hostileName, 'en'));
    });

    it('escapes interpolated href URLs so they cannot break out of the attribute', () => {
      expectEscapedHref(EmailTemplates.passwordReset('Ada', hostileUrl, 'en'), hostileUrl);
      expectEscapedHref(EmailTemplates.emailVerification('Ada', hostileUrl, 'en'), hostileUrl);
      expectEscapedHref(EmailTemplates.welcome('Ada', hostileUrl, 'en'), hostileUrl);
      expectEscapedHref(EmailTemplates.invitation(hostileUrl, 'en'), hostileUrl);
    });

    it('keeps a normal name readable as text', () => {
      expect(EmailTemplates.passwordReset('John Doe', 'https://example.com/reset', 'en')).toContain(
        'John Doe'
      );
      expect(EmailTemplates.welcome('Jane Smith', 'https://example.com/login', 'en')).toContain(
        'Jane Smith'
      );
      expect(
        EmailTemplates.emailVerification('Bob Johnson', 'https://example.com/verify', 'en')
      ).toContain('Bob Johnson');
      expect(EmailTemplates.accountDeleted('Alice Williams', 'en')).toContain('Alice Williams');
    });

    it('escapes template titles', () => {
      const html = EmailTemplates.passwordReset('Ada', 'https://example.com/reset', 'en');
      expect(html).toMatch(/<title>[^<]*<\/title>/);
      expect(html).not.toContain('<title>Reset your password<script>');
    });
  });

  describe('localization', () => {
    it('renders invitation, reset, verification, account-deleted, and welcome in Spanish, English, and Catalan', () => {
      const resetEs = EmailTemplates.passwordReset('Ada', 'https://example.com/reset', 'es');
      const resetEn = EmailTemplates.passwordReset('Ada', 'https://example.com/reset', 'en');
      const resetCa = EmailTemplates.passwordReset('Ada', 'https://example.com/reset', 'ca');
      expect(resetEs).toContain('Restablece tu contraseña');
      expect(resetEn).toContain('Reset your password');
      expect(resetCa).toContain('Restableix la contrasenya');

      const inviteEs = EmailTemplates.invitation('https://example.com/invite', 'es');
      const inviteEn = EmailTemplates.invitation('https://example.com/invite', 'en');
      const inviteCa = EmailTemplates.invitation('https://example.com/invite', 'ca');
      expect(inviteEs).toContain('Te han invitado a KH Hub');
      expect(inviteEn).toContain('You are invited to KH Hub');
      expect(inviteCa).toContain('T&#x27;han convidat a KH Hub');

      const verifyEs = EmailTemplates.emailVerification('Ada', 'https://example.com/verify', 'es');
      const verifyEn = EmailTemplates.emailVerification('Ada', 'https://example.com/verify', 'en');
      const verifyCa = EmailTemplates.emailVerification('Ada', 'https://example.com/verify', 'ca');
      expect(verifyEs).toContain('Verifica tu correo');
      expect(verifyEn).toContain('Verify your email');
      expect(verifyCa).toContain('Verifica el teu correu');

      const deletedEs = EmailTemplates.accountDeleted('Ada', 'es');
      const deletedEn = EmailTemplates.accountDeleted('Ada', 'en');
      const deletedCa = EmailTemplates.accountDeleted('Ada', 'ca');
      expect(deletedEs).toContain('Tu cuenta ha sido eliminada');
      expect(deletedEn).toContain('Your account has been deleted');
      expect(deletedCa).toContain('El teu compte s&#x27;ha eliminat');

      const welcomeEs = EmailTemplates.welcome('Ada', 'https://example.com/login', 'es');
      const welcomeEn = EmailTemplates.welcome('Ada', 'https://example.com/login', 'en');
      const welcomeCa = EmailTemplates.welcome('Ada', 'https://example.com/login', 'ca');
      expect(welcomeEs).toContain('Bienvenido a KH Hub');
      expect(welcomeEn).toContain('Welcome to KH Hub');
      expect(welcomeCa).toContain('Benvingut a KH Hub');
    });

    it('uses Spanish when language is missing or unknown', () => {
      expect(EmailTemplates.passwordReset('Ada', 'https://example.com/reset')).toContain(
        'Restablece tu contraseña'
      );
      expect(EmailTemplates.invitation('https://example.com/invite', 'fr')).toContain(
        'Te han invitado a KH Hub'
      );
      expect(EmailTemplates.accountDeleted('Ada', null)).toContain('Tu cuenta ha sido eliminada');
    });
  });

  describe('passwordReset', () => {
    it('should return HTML template with name and reset URL', () => {
      const html = EmailTemplates.passwordReset(
        'John Doe',
        'https://example.com/reset?token=abc123',
        'en'
      );

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html>');
      expect(html).toContain('Reset your password');
      expect(html).toContain('John Doe');
      expect(html).toContain('https://example.com/reset?token=abc123');
      expect(html).toContain('Reset Password');
      expect(html).toContain('KH Hub');
    });

    it('should escape special characters in name', () => {
      const html = EmailTemplates.passwordReset("O'Brien & Co.", 'https://example.com/reset', 'en');

      expect(html).toContain('O&#x27;Brien &amp; Co.');
      expect(html).not.toContain("O'Brien & Co.");
    });

    it('should include reset URL in anchor tag', () => {
      const html = EmailTemplates.passwordReset(
        'Test User',
        'https://example.com/reset?token=xyz',
        'en'
      );

      expect(html).toContain('href="https://example.com/reset?token=xyz"');
    });
  });

  describe('welcome', () => {
    it('should return HTML template with name and login URL', () => {
      const html = EmailTemplates.welcome('Jane Smith', 'https://example.com/login', 'en');

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html>');
      expect(html).toContain('Welcome to KH Hub');
      expect(html).toContain('Jane Smith');
      expect(html).toContain('https://example.com/login');
      expect(html).toContain('Get Started');
      expect(html).toContain('KH Hub');
    });

    it('should handle accented names as readable text', () => {
      const html = EmailTemplates.welcome('María José', 'https://example.com/login', 'en');

      expect(html).toContain('María José');
    });

    it('should include login URL in anchor tag', () => {
      const html = EmailTemplates.welcome('Test User', 'https://example.com/login', 'en');

      expect(html).toContain('href="https://example.com/login"');
    });
  });

  describe('emailVerification', () => {
    it('should return HTML template with name and verification URL', () => {
      const html = EmailTemplates.emailVerification(
        'Bob Johnson',
        'https://example.com/verify?token=def456',
        'en'
      );

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html>');
      expect(html).toContain('Verify your email');
      expect(html).toContain('Bob Johnson');
      expect(html).toContain('https://example.com/verify?token=def456');
      expect(html).toContain('Verify Email');
      expect(html).toContain('KH Hub');
    });

    it('should handle accented names as readable text', () => {
      const html = EmailTemplates.emailVerification('François', 'https://example.com/verify', 'en');

      expect(html).toContain('François');
    });

    it('should include verification URL in anchor tag', () => {
      const html = EmailTemplates.emailVerification(
        'Test User',
        'https://example.com/verify?token=abc',
        'en'
      );

      expect(html).toContain('href="https://example.com/verify?token=abc"');
    });
  });

  describe('invitation', () => {
    it('renders the invitation template with an escaped accept URL', () => {
      const html = EmailTemplates.invitation('https://example.com/auth/invite?token=abc', 'en');

      expect(html).toContain('You are invited to KH Hub');
      expect(html).toContain('href="https://example.com/auth/invite?token=abc"');
      expect(html).toContain('Accept invitation');
    });
  });

  describe('accountDeleted', () => {
    it('should return HTML template with name', () => {
      const html = EmailTemplates.accountDeleted('Alice Williams', 'en');

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html>');
      expect(html).toContain('Account Deleted');
      expect(html).toContain('Alice Williams');
      expect(html).toContain('Your account has been deleted');
      expect(html).toContain('KH Hub');
    });

    it('should escape special characters in name', () => {
      const html = EmailTemplates.accountDeleted("D'Angelo", 'en');

      expect(html).toContain('D&#x27;Angelo');
      expect(html).not.toContain("D'Angelo");
    });

    it('should not include any URL', () => {
      const html = EmailTemplates.accountDeleted('Test User', 'en');

      expect(html).not.toContain('href=');
    });
  });

  describe('light visual layout', () => {
    const templates = [
      EmailTemplates.passwordReset('Ada', 'https://example.com/reset', 'en'),
      EmailTemplates.welcome('Ada', 'https://example.com/login', 'en'),
      EmailTemplates.emailVerification('Ada', 'https://example.com/verify', 'en'),
      EmailTemplates.invitation('https://example.com/invite', 'en'),
      EmailTemplates.accountDeleted('Ada', 'en'),
    ];

    it('renders every account email on the locked light paper layout', () => {
      for (const html of templates) {
        expect(html).toContain('#f6f1e8');
        expect(html).toContain('#2c2a28');
        expect(html).toContain('#2c4460');
        expect(html).toContain('#fbf8f3');
        expect(html).not.toContain('#0a0a0f');
        expect(html).not.toContain('linear-gradient');
        expect(html).not.toContain('-webkit-background-clip: text');
        expect(html).not.toContain('#00d4ff');
        expect(html).not.toContain('#a855f7');
      }
    });
  });

  describe('template structure', () => {
    it('should include proper HTML structure in all templates', () => {
      const templates = [
        EmailTemplates.passwordReset('Test', 'https://example.com/reset', 'en'),
        EmailTemplates.welcome('Test', 'https://example.com/login', 'en'),
        EmailTemplates.emailVerification('Test', 'https://example.com/verify', 'en'),
        EmailTemplates.invitation('https://example.com/invite', 'en'),
        EmailTemplates.accountDeleted('Test', 'en'),
      ];

      templates.forEach((html) => {
        expect(html).toContain('<!DOCTYPE html>');
        expect(html).toContain('<html>');
        expect(html).toContain('<head>');
        expect(html).toContain('<body');
        expect(html).toContain('KH Hub');
      });
    });

    it('should include meta tags in all templates', () => {
      const templates = [
        EmailTemplates.passwordReset('Test', 'https://example.com/reset', 'en'),
        EmailTemplates.welcome('Test', 'https://example.com/login', 'en'),
        EmailTemplates.emailVerification('Test', 'https://example.com/verify', 'en'),
        EmailTemplates.accountDeleted('Test', 'en'),
      ];

      templates.forEach((html) => {
        expect(html).toContain('<meta charset="utf-8">');
        expect(html).toContain('<meta name="viewport"');
      });
    });
  });
});
