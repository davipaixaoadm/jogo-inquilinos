import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Caminhos relativos: o build funciona em qualquer subpasta.
  base: './',
  plugins: [react()],
  build: {
    // Duas páginas: o jogo e o editor de móveis.
    rolldownOptions: {
      input: {
        main: 'index.html',
        editor: 'editor.html',
      },
    },
  },
});
