import { defineConfig } from 'vite';

// No GitHub Pages o site fica em /<repositório>/; no Netlify e no dev, na raiz.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
});
