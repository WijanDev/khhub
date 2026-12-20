import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'khhub-root',
    globals: true,
    environment: 'node',
    include: [
      'scaffold/**/*.{test,spec}.{ts,tsx}',
      'shared/**/*.{test,spec}.{ts,tsx}',
      'server/**/*.{test,spec}.{ts,tsx}',
    ],
  },
});
