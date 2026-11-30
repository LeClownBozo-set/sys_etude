import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

function copyRootDataJson(): Plugin {
  return {
    name: 'copy-root-data-json',
    apply: 'build',
    closeBundle() {
      const src = path.resolve(__dirname, 'data.json');
      const dest = path.resolve(__dirname, 'dist', 'data.json');
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), copyRootDataJson()],
  server: {
    port: 5173,
    open: false,
  },
});
