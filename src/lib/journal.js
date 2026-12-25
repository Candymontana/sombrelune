import { getImage } from 'astro:assets';

const uploads = import.meta.glob('/src/assets/uploads/*.{webp,jpg,jpeg,png,gif,avif}', { eager: true, import: 'default' });

/** HTML d'un article, avec les images ajoutées depuis l'admin optimisées. */
export async function journalHtml(entry) {
  let html = entry.rendered?.html ?? '';
  const found = new Set([...html.matchAll(/src="(\/src\/assets\/uploads\/[^"]+)"/g)].map((m) => m[1]));
  for (const path of found) {
    const src = uploads[decodeURI(path)];
    if (!src) throw new Error(`Image introuvable dans « ${entry.data.titre} » : ${path}`);
    const image = await getImage({ src, width: Math.min(1600, src.width), format: 'webp' });
    html = html.replaceAll(`src="${path}"`, `src="${image.src}" width="${image.attributes.width}" height="${image.attributes.height}" loading="lazy"`);
  }
  return html;
}
