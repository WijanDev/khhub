import { defineConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import {
  inspectSignedOutSignInGoogleControl,
  measurePublicHeaderFit,
  measureUsersListFit,
  openLocalApp,
  requestLocalApp,
  visitSignedInAuthPage,
  visitSignedOutAuthPage,
} from './tests/browser/commands';

const alias = {
  '@': path.resolve(__dirname, './src'),
  '@app': path.resolve(__dirname, './src/features/app'),
  '@public': path.resolve(__dirname, './src/features/public'),
  '@settings': path.resolve(__dirname, './src/features/settings'),
  '@shared': path.resolve(__dirname, './src/shared'),
  '@auth': path.resolve(__dirname, './src/features/auth'),
  '@tenants': path.resolve(__dirname, './src/features/tenants'),
  '@users': path.resolve(__dirname, './src/features/users'),
};

export default defineConfig({
  plugins: [react()],
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
    },
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'khhub-root',
          globals: true,
          environment: 'node',
          setupFiles: ['./tests/routes/test-utils/setup.ts'],
          include: ['tests/**/*.{test,spec}.{ts,tsx}'],
          exclude: ['tests/browser/**'],
          testTimeout: 15_000,
        },
      },
      {
        resolve: { alias },
        test: {
          name: 'khhub-browser',
          include: ['tests/browser/**/*.{test,spec}.{ts,tsx}'],
          globalSetup: ['./tests/browser/global-setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            commands: {
              openLocalApp,
              requestLocalApp,
              measurePublicHeaderFit,
              measureUsersListFit,
              visitSignedInAuthPage,
              visitSignedOutAuthPage,
              inspectSignedOutSignInGoogleControl,
            },
          },
        },
      },
    ],
  },
  resolve: {
    alias,
  },
});
