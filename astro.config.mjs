import { defineConfig } from 'astro/config';
// SITE et BASE sont fournis par GitHub au moment de la mise en ligne.
export default defineConfig({
  site: process.env.SITE || undefined,
  base: process.env.BASE || '/',
  trailingSlash: 'always',
  markdown: { syntaxHighlight: false },
  // Règles de sécurité : le navigateur refuse tout script ou style qui ne vient pas du site.
  security: {
    csp: {
      directives: ["default-src 'self'", "img-src 'self' data:", "font-src 'self' data:", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'"],
    },
  },
});
