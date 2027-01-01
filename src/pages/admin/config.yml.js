// Configuration de la page d'admin. Le dépôt GitHub est rempli tout seul lors de la mise en ligne.
// (Le JSON est du YAML valide.)
const titre = { name: 'titre', label: 'Titre', widget: 'string', hint: 'Entoure un mot de ~ pour le barrer : Le silence ~ne~ fait pas de bruit.' };
const communs = [
  { name: 'date', label: 'Date', widget: 'datetime', type: 'date', format: 'YYYY-MM-DD', default: '{{now}}' },
  { name: 'langue', label: 'Langue du texte', widget: 'select', default: 'fr', options: [
    { label: 'Français', value: 'fr' }, { label: 'Anglais', value: 'en' }, { label: 'Autre', value: 'autre' }] },
  { name: 'brouillon', label: 'Brouillon', widget: 'boolean', default: false, required: false, hint: 'Activé : la page n’apparaît pas sur le site.' },
];
const collection = (name, label, label_singular, fields, format = { extension: 'yml', format: 'yaml' }) => ({
  name, label, label_singular, folder: `src/content/${name}`, create: true, slug: '{{slug}}', identifier_field: 'titre',
  summary: '{{titre}}', sortable_fields: { fields: ['date', 'titre'], default: { field: 'date', direction: 'descending' } },
  ...format, fields,
});

export function GET() {
  const config = {
    backend: { name: 'github', repo: process.env.GITHUB_REPOSITORY ?? 'mon-compte/mon-site', branch: process.env.GITHUB_REF_NAME ?? 'main' },
    media_folder: 'src/assets/uploads',
    public_folder: '/src/assets/uploads',
    // Les photos sont allégées et converties en WebP avant l'envoi, HEIC de l'iPhone compris.
    media_libraries: { default: { config: { slugify_filename: true, transformations: { raster_image: { format: 'webp', quality: 85, width: 2400, height: 2400 } } } } },
    slug: { encoding: 'unicode', clean_accents: true, maxlength: 80 },
    output: { omit_empty_optional_fields: true },
    collections: [
      collection('chansons', 'Chansons (Caramello)', 'Chanson', [
        titre,
        { name: 'paroles', label: 'Paroles', widget: 'text', hint: 'Les retours à la ligne sont conservés. Écris [Refrain] ou [Couplet 1] seul sur une ligne pour faire un repère.' },
        { name: 'liens', label: 'Liens pour écouter', label_singular: 'Lien', widget: 'list', required: false, summary: '{{fields.nom}}', fields: [
          { name: 'nom', label: 'Nom', widget: 'string', hint: 'Par exemple YouTube, Spotify ou SoundCloud' },
          { name: 'url', label: 'Adresse', widget: 'string', pattern: ['^https?://\\S+$', 'Colle l’adresse complète, qui commence par https://'] }] },
        { name: 'note', label: 'À propos de cette chanson', widget: 'text', required: false },
        ...communs,
      ]),
      collection('poemes', 'Poèmes (Candy Sombrelune)', 'Poème', [
        titre,
        { name: 'texte', label: 'Texte', widget: 'text', hint: 'Les retours à la ligne et les espaces sont conservés.' },
        ...communs,
      ]),
      collection('photos', 'Photos', 'Série de photos', [
        titre,
        { name: 'images', label: 'Photos', label_singular: 'Photo', widget: 'list', min: 1, summary: '{{fields.description}}', fields: [
          { name: 'image', label: 'Image', widget: 'image' },
          { name: 'description', label: 'Description', widget: 'string', required: false, hint: 'Affichée en légende et lue aux personnes aveugles.' }] },
        { name: 'note', label: 'Texte d’introduction', widget: 'text', required: false },
        ...communs,
      ]),
      collection('journal', 'Journal', 'Article', [
        titre, ...communs, { name: 'body', label: 'Texte', widget: 'markdown' },
      ], { extension: 'md', format: 'yaml-frontmatter' }),
    ],
  };
  return new Response(JSON.stringify(config, null, 2));
}
