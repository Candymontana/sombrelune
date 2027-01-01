// Page d'admin. Seuls les scripts hébergés sur ce site peuvent s'y exécuter : le jeton y est saisi.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const csp = [
  "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net", "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
  "img-src 'self' data: blob: https:", "media-src 'self' data: blob: https:", "connect-src 'self' data: blob: https:",
  "frame-src 'self' blob:", "manifest-src 'self' blob:", "object-src 'none'", "base-uri 'none'",
].join('; ');
export const GET = () => new Response(`<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="${csp}" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <title>Écrire et publier</title>
    <link href="${base}/admin/config.yml" type="text/yaml" rel="cms-config-url" />
  </head>
  <body>
    <script type="module" src="${base}/admin/cms/sveltia-cms.js"></script>
  </body>
</html>
`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
