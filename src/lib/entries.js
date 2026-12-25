import { getCollection } from 'astro:content';

/** Publications visibles d'une rubrique, de la plus récente à la plus ancienne. */
export async function entries(section) {
  const all = await getCollection(section, ({ data }) => !data.brouillon);
  return all.sort((a, b) => b.data.date - a.data.date || a.id.localeCompare(b.id));
}
