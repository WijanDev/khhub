import i18next from 'i18next';
import es from './locales/es.json';
import en from './locales/en.json';
import ca from './locales/ca.json';
import { defaultMailLanguage, resolveMailLanguage, type MailLanguage } from './mail-language';

const mailI18n = i18next.createInstance();

void mailI18n.init({
  lng: defaultMailLanguage,
  fallbackLng: defaultMailLanguage,
  supportedLngs: ['es', 'en', 'ca'],
  resources: {
    es: { translation: es },
    en: { translation: en },
    ca: { translation: ca },
  },
  interpolation: {
    escapeValue: false,
  },
});

export function mailText(language: unknown, key: string, values?: Record<string, string>): string {
  const lng: MailLanguage = resolveMailLanguage(language);
  return mailI18n.t(key, { lng, ...values });
}

export function mailSubject(language: unknown, template: string): string {
  return mailText(language, `${template}.subject`);
}
