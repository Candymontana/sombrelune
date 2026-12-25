// Copie l'outil d'admin (Sveltia CMS) dans le site, pour ne dépendre d'aucun serveur externe.
import { cpSync, rmSync } from 'node:fs';
const from = new URL('../node_modules/@sveltia/cms/dist/', import.meta.url);
const to = new URL('../public/admin/cms/', import.meta.url);
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true, filter: (f) => !f.endsWith('.map') });
