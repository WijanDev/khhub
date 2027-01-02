export const mailLanguages = ['es', 'en', 'ca'] as const;

export type MailLanguage = (typeof mailLanguages)[number];

export const defaultMailLanguage: MailLanguage = 'es';

export function resolveMailLanguage(value: unknown): MailLanguage {
  if (typeof value !== 'string') {
    return defaultMailLanguage;
  }

  const base = value.trim().toLowerCase().split('-')[0];
  return mailLanguages.includes(base as MailLanguage)
    ? (base as MailLanguage)
    : defaultMailLanguage;
}
