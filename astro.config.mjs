import { defineConfig } from 'astro/config';
// SITE et BASE sont fournis par GitHub au moment de la mise en ligne.
export default defineConfig({
  site: process.env.SITE || undefined,
  base: process.env.BASE || '/',
  trailingSlash: 'always',
});
