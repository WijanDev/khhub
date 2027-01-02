/**
 * Email template helpers
 * Provider-agnostic HTML templates
 */

import { escapeHtml } from './html';
import { mailText } from './mail-i18n';
import { resolveMailLanguage } from './mail-language';

const LAYOUT = {
  backgroundColor: '#0a0a0f',
  textColor: '#e8e8f0',
  cardBackground: 'linear-gradient(135deg, #15151f 0%, #1a1a28 100%)',
  accentGradient: 'linear-gradient(135deg, #00d4ff 0%, #a855f7 50%, #ff006a 100%)',
  mutedColor: '#9090a0',
  secondaryMutedColor: '#606070',
  borderColor: 'rgba(255, 255, 255, 0.06)',
};

/**
 * Wraps content in the shared email HTML structure
 */
function wrapTemplate(title: string, content: string, language: unknown): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: ${LAYOUT.backgroundColor}; color: ${LAYOUT.textColor}; padding: 40px 20px;">
  <div style="max-width: 480px; margin: 0 auto; background: ${LAYOUT.cardBackground}; border-radius: 12px; padding: 40px; border: 1px solid ${LAYOUT.borderColor};">
    <h1 style="margin: 0 0 24px; font-size: 24px; background: ${LAYOUT.accentGradient}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
      KH Hub
    </h1>
    ${content}
    <hr style="margin: 32px 0; border: none; border-top: 1px solid ${LAYOUT.borderColor};">
    <p style="margin: 0; color: ${LAYOUT.secondaryMutedColor}; font-size: 12px;">
      ${escapeHtml(mailText(language, 'layoutFooter'))}
    </p>
  </div>
</body>
</html>
`;
}

function actionButton(url: string, label: string): string {
  return `<a href="${escapeHtml(url)}" style="display: inline-block; background: linear-gradient(135deg, #00d4ff 0%, #a855f7 100%); color: #0a0a0f; text-decoration: none; padding: 12px 32px; border-radius: 8px; font-weight: 600; font-size: 14px;">
      ${escapeHtml(label)}
    </a>`;
}

export const EmailTemplates = {
  /**
   * Password reset email HTML template
   */
  passwordReset(name: string, resetUrl: string, language?: unknown): string {
    const lng = resolveMailLanguage(language);
    const safeName = escapeHtml(name);
    const content = `
    <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600;">
      ${escapeHtml(mailText(lng, 'passwordReset.heading'))}
    </h2>
    <p style="margin: 0 0 24px; color: ${LAYOUT.mutedColor}; line-height: 1.6;">
      ${mailText(lng, 'passwordReset.greeting', { name: safeName })}<br><br>
      ${escapeHtml(mailText(lng, 'passwordReset.body'))}
    </p>
    ${actionButton(resetUrl, mailText(lng, 'passwordReset.action'))}
    <p style="margin: 24px 0 0; color: ${LAYOUT.secondaryMutedColor}; font-size: 13px; line-height: 1.6;">
      ${escapeHtml(mailText(lng, 'passwordReset.ignore'))}
    </p>
    `;
    return wrapTemplate(mailText(lng, 'passwordReset.title'), content, lng);
  },

  /**
   * Welcome email HTML template
   */
  welcome(name: string, loginUrl: string, language?: unknown): string {
    const lng = resolveMailLanguage(language);
    const safeName = escapeHtml(name);
    const content = `
    <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600;">
      ${mailText(lng, 'welcome.heading', { name: safeName })}
    </h2>
    <p style="margin: 0 0 24px; color: ${LAYOUT.mutedColor}; line-height: 1.6;">
      ${escapeHtml(mailText(lng, 'welcome.body'))}
    </p>
    ${actionButton(loginUrl, mailText(lng, 'welcome.action'))}
    `;
    return wrapTemplate(mailText(lng, 'welcome.title'), content, lng);
  },

  /**
   * Email verification HTML template
   */
  emailVerification(name: string, verificationUrl: string, language?: unknown): string {
    const lng = resolveMailLanguage(language);
    const safeName = escapeHtml(name);
    const content = `
    <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600;">
      ${escapeHtml(mailText(lng, 'emailVerification.heading'))}
    </h2>
    <p style="margin: 0 0 24px; color: ${LAYOUT.mutedColor}; line-height: 1.6;">
      ${mailText(lng, 'emailVerification.greeting', { name: safeName })}<br><br>
      ${escapeHtml(mailText(lng, 'emailVerification.body'))}
    </p>
    ${actionButton(verificationUrl, mailText(lng, 'emailVerification.action'))}
    <p style="margin: 24px 0 0; color: ${LAYOUT.secondaryMutedColor}; font-size: 13px; line-height: 1.6;">
      ${escapeHtml(mailText(lng, 'emailVerification.ignore'))}
    </p>
    `;
    return wrapTemplate(mailText(lng, 'emailVerification.title'), content, lng);
  },

  /**
   * Invitation email HTML template. The invite URL is interpolated as provided.
   */
  invitation(inviteUrl: string, language?: unknown): string {
    const lng = resolveMailLanguage(language);
    const content = `
    <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600;">
      ${escapeHtml(mailText(lng, 'invitation.heading'))}
    </h2>
    <p style="margin: 0 0 24px; color: ${LAYOUT.mutedColor}; line-height: 1.6;">
      ${escapeHtml(mailText(lng, 'invitation.body'))}
    </p>
    ${actionButton(inviteUrl, mailText(lng, 'invitation.action'))}
    <p style="margin: 24px 0 0; color: ${LAYOUT.secondaryMutedColor}; font-size: 13px; line-height: 1.6;">
      ${escapeHtml(mailText(lng, 'invitation.ignore'))}
    </p>
    `;
    return wrapTemplate(mailText(lng, 'invitation.title'), content, lng);
  },

  /**
   * Account deleted email HTML template
   */
  accountDeleted(name: string, language?: unknown): string {
    const lng = resolveMailLanguage(language);
    const safeName = escapeHtml(name);
    const content = `
    <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600;">
      ${escapeHtml(mailText(lng, 'accountDeleted.heading'))}
    </h2>
    <p style="margin: 0 0 24px; color: ${LAYOUT.mutedColor}; line-height: 1.6;">
      ${mailText(lng, 'accountDeleted.greeting', { name: safeName })}<br><br>
      ${escapeHtml(mailText(lng, 'accountDeleted.body'))}
    </p>
    `;
    return wrapTemplate(mailText(lng, 'accountDeleted.title'), content, lng);
  },
};
