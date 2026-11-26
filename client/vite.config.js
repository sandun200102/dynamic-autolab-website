import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const shared = fileURLToPath(new URL('../shared/', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, 'VITE_');
  const proxy = { '/api': env.VITE_API_PROXY_TARGET || 'http://localhost:4000' };
  return {
    root,
    plugins: [react()],
    server: { proxy, fs: { allow: [root, shared, fileURLToPath(new URL('../server/seed.json', import.meta.url))] } },
    preview: { proxy },
  };
});
