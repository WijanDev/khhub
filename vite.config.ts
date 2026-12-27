import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    cloudflare({
      viteEnvironment: { name: 'ssr' },
      persistState: { path: '.wrangler/state' },
    }),
    tanstackStart(),
    react(),
    tailwindcss(),
  ],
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
