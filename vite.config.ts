import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base works seamlessly on Cloudflare Pages, GitHub Pages, and localhost
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
