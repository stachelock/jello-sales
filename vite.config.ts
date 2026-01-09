import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  publicDir: fileURLToPath(new URL('./src/public', import.meta.url)),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 4186,
    strictPort: true
  },
  define: {
    __DEV_DEMO_MODE__: JSON.stringify(process.env.VITE_DEV_DEMO_MODE === 'true'),
  }
});

