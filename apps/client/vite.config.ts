import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Caminhos relativos: o build funciona em qualquer subpasta (preview, artefato).
  base: './',
  plugins: [react()],
  build: {
    // O Phaser sozinho passa de 1 MB; o tamanho de cada motor é medido na fase 0.
    chunkSizeWarningLimit: 2000,
  },
});
