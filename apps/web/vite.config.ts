import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const ROOT = resolve(import.meta.dirname, '../..');

export default defineConfig(({ mode }) => {
  const { API_PORT = '3000', WEB_PORT = '5173' } = loadEnv(mode, ROOT, ['API_PORT', 'WEB_PORT']);

  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
    server: {
      port: Number(WEB_PORT),
      strictPort: true,
      proxy: { '/v1': `http://localhost:${API_PORT}` },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
    },
  };
});
