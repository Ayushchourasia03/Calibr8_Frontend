import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The browser calls /api on the dev server; Vite forwards it to the Calibr8 backend.
    proxy: { '/api': { target: process.env.VITE_BACKEND_URL ?? 'http://localhost:3000', changeOrigin: true } },
  },
  // the editor loads late; preparing it up front avoids a reload the first time it opens in development
  optimizeDeps: {
    include: [
      '@monaco-editor/react', 'monaco-editor/editor/editor.api.js', 'monaco-editor/features/register.all.js',
      ...['cpp', 'java', 'javascript', 'python', 'sql'].map((l) => `monaco-editor/languages/definitions/${l}/register.js`),
    ],
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rollupOptions: {
      output: {
        // Monaco is only loaded on solve pages; keep the vendor split predictable
        manualChunks: { react: ['react', 'react-dom', 'react-router'], query: ['@tanstack/react-query'] },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
  },
});
