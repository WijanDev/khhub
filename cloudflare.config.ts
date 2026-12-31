import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'khhub',
    compatibilityDate: '2024-12-30',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '@tanstack/react-start/server-entry',
    env: {
      ENVIRONMENT: bindings.text('development'),
      WEB_APP_URL: bindings.text('http://localhost:3000'),
      AUTH_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      APPLE_CLIENT_ID: bindings.secret(),
      APPLE_CLIENT_SECRET: bindings.secret(),
      EMAIL: bindings.sendEmail({ dev: { remote: true } }),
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
