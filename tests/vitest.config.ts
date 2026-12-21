import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    name: 'khhub-root',
    globals: true,
    environment: 'node',
    setupFiles: ['./routes/test-utils/setup.ts'],
    include: [
      'scaffold/**/*.{test,spec}.{ts,tsx}',
      'shared/**/*.{test,spec}.{ts,tsx}',
      'server/**/*.{test,spec}.{ts,tsx}',
      'routes/**/*.{test,spec}.{ts,tsx}',
      'auth/**/*.{test,spec}.{ts,tsx}',
      'functions/**/*.{test,spec}.{ts,tsx}',
      'storage/**/*.{test,spec}.{ts,tsx}',
    ],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '../src'),
      '@app': path.resolve(__dirname, '../src/features/app'),
      '@public': path.resolve(__dirname, '../src/features/public'),
      '@settings': path.resolve(__dirname, '../src/features/settings'),
      '@shared': path.resolve(__dirname, '../src/shared'),
      '@auth': path.resolve(__dirname, '../src/features/auth'),
      '@tenants': path.resolve(__dirname, '../src/features/tenants'),
      '@users': path.resolve(__dirname, '../src/features/users'),
    },
  },
});
