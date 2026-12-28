import { defineConfig, lazyPlugins } from 'vite-plus';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  fmt: {
    semi: true,
    singleQuote: true,
    tabWidth: 2,
    trailingComma: 'es5',
    printWidth: 100,
    sortPackageJson: false,
    ignorePatterns: ['src/routeTree.gen.ts'],
  },
  lint: {
    rules: {
      'vite-plus/prefer-vite-plus-imports': 'error',
      'vite-plus/vitest-matcher-types': 'error',
    },
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    options: { typeAware: true },
    ignorePatterns: ['src/routeTree.gen.ts'],
  },
  plugins: lazyPlugins(() => [
    cloudflare({
      viteEnvironment: { name: 'ssr' },
      persistState: { path: '.wrangler/state' },
      remoteBindings: process.env.KH_HUB_DISABLE_REMOTE_BINDINGS !== '1',
    }),
    tanstackStart(),
    react(),
    tailwindcss(),
  ]),
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@app': resolve(__dirname, './src/features/app'),
      '@auth': resolve(__dirname, './src/features/auth'),
      '@public': resolve(__dirname, './src/features/public'),
      '@settings': resolve(__dirname, './src/features/settings'),
      '@shared': resolve(__dirname, './src/shared'),
      '@tenants': resolve(__dirname, './src/features/tenants'),
      '@users': resolve(__dirname, './src/features/users'),
    },
  },
  server: {
    port: 3000,
  },
});
