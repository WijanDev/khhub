import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    name: 'khhub-root',
    globals: true,
    environment: 'node',
    setupFiles: ['./tests/routes/test-utils/setup.ts'],
    include: ['tests/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'json-summary'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@app': path.resolve(__dirname, './src/features/app'),
      '@public': path.resolve(__dirname, './src/features/public'),
      '@settings': path.resolve(__dirname, './src/features/settings'),
      '@shared': path.resolve(__dirname, './src/shared'),
      '@auth': path.resolve(__dirname, './src/features/auth'),
      '@tenants': path.resolve(__dirname, './src/features/tenants'),
      '@users': path.resolve(__dirname, './src/features/users'),
    },
  },
});
