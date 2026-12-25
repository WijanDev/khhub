import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'khhub',
    compatibilityDate: '2024-12-30',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '@tanstack/react-start/server-entry',
    env: {
      ENVIRONMENT: bindings.text('development'),
      EMAIL_PROVIDER: bindings.text('resend'),
      WEB_APP_URL: bindings.text('http://localhost:3000'),
      AUTH_SECRET: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
      MAILGUN_API_KEY: bindings.secret(),
      MAILGUN_DOMAIN: bindings.secret(),
      UNOSEND_API_KEY: bindings.secret(),
      DB: bindings.d1({
        name: 'khhub-start-db',
        id: 'local-khhub-start-db',
      }),
      CACHE: bindings.kv({
        id: 'local-khhub-start-cache',
      }),
      STORAGE: bindings.r2({
        name: 'khhub-start-storage',
      }),
    },
  },
});
