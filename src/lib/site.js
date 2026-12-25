// Textes du site et réglages communs. Pour changer un nom ou un libellé, c'est ici.
export const NOMS = { ecriture: 'Candy Sombrelune', chanson: 'Caramello' };

export const LANGS = ['fr', 'en'];
export const SECTIONS = ['chansons', 'poemes', 'photos', 'journal'];
export const voice = (section) => (section === 'chansons' ? 'caramello' : 'candy');

export const T = {
  fr: {
    chansons: 'Chansons', poemes: 'Poèmes', photos: 'Photos', journal: 'Journal',
    description: 'Les poèmes, le journal et les photos de Candy Sombrelune, les chansons de Caramello.',
    skip: 'Aller au contenu', nav: 'Rubriques', home: 'Accueil', other: 'English',
    listen: 'Écouter', about: 'À propos de cette chanson', newer: 'Plus récent', older: 'Plus ancien',
    all: { chansons: 'Toutes les chansons', poemes: 'Tous les poèmes', photos: 'Toutes les photos', journal: 'Tout le journal' },
    empty: { chansons: 'Aucune chanson publiée pour le moment.', poemes: 'Aucun poème publié pour le moment.', photos: 'Aucune photo publiée pour le moment.', journal: 'Rien dans le journal pour le moment.' },
    skyHour: 'Heure du ciel', skyNow: "Revenir à l'heure actuelle", pause: 'Arrêter les nuages', play: 'Relancer les nuages',
    close: 'Fermer', prev: 'Photo précédente', next: 'Photo suivante', enlarge: 'Agrandir la photo', last: 'Dernier poème',
    lost: 'Cette page n’existe pas.', back: "Retour à l'accueil",
    moon: ['Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Lune gibbeuse croissante', 'Pleine lune', 'Lune gibbeuse décroissante', 'Dernier quartier', 'Dernier croissant'],
  },
  en: {
    chansons: 'Songs', poemes: 'Poems', photos: 'Photos', journal: 'Journal',
    description: 'Poems, journal and photos by Candy Sombrelune, songs by Caramello.',
    skip: 'Skip to content', nav: 'Sections', home: 'Home', other: 'Français',
    listen: 'Listen', about: 'About this song', newer: 'Newer', older: 'Older',
    all: { chansons: 'All songs', poemes: 'All poems', photos: 'All photos', journal: 'Full journal' },
    empty: { chansons: 'No songs published yet.', poemes: 'No poems published yet.', photos: 'No photos published yet.', journal: 'Nothing in the journal yet.' },
    skyHour: 'Time in the sky', skyNow: 'Back to the current time', pause: 'Stop the clouds', play: 'Move the clouds',
    close: 'Close', prev: 'Previous photo', next: 'Next photo', enlarge: 'Enlarge the photo', last: 'Latest poem',
    lost: 'This page does not exist.', back: 'Back to home',
    moon: ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous moon', 'Full moon', 'Waning gibbous moon', 'Last quarter', 'Waning crescent'],
  },
};

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const link = (lang, path = '') => `${BASE}/${lang === 'en' ? 'en/' : ''}${path}`;
export const langPaths = () => LANGS.map((lang) => ({ params: { lang: lang === 'fr' ? undefined : lang }, props: { lang } }));
export const day = (date, lang) => new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
export const textLang = (l) => (l === 'autre' ? '' : l);
export const firstLines = (text, n) =>
  text.split('\n').filter((l) => l.trim() && !/^\s*\[.*\]\s*$/.test(l)).slice(0, n).join('\n');

// Petits mots composés en caractères simples ; les autres sont en calligraphie.
const PETITS = new Set(`le la les un une des de du d' l' j' m' t' s' n' c' qu' et ou où à au aux en dans sur sous par pour sans avec entre vers chez
ce cet cette ces mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs je tu il elle on nous vous ils elles me te se
que qui quoi dont ne pas est es suis sont si mais donc car ni comme plus : ; ! ? – — &
the a an of in on at to for from with by and or is are be my your his her its our their i you we they it that this not but as so`.split(/\s+/));

/** Titre sans les signes de mise en forme. */
export const plain = (title) => title.replace(/~([^~]+)~/g, '$1');

/** Découpe un titre en morceaux { t, small, strike }. ~mot~ donne un mot barré. */
export function titleParts(title) {
  const words = [];
  for (const [i, chunk] of title.replaceAll('’', "'").split(/~([^~]+)~/).entries()) {
    for (const w of chunk.split(/(\s+|(?<=\b(?:[ldjmtsnc]|qu)'))/i)) {
      if (!w) continue;
      const space = !w.trim();
      const bare = w.toLowerCase().replace(/[.,!?…"«»()]+$/, '') || w;
      words.push({ t: w.replaceAll("'", '’'), space, small: !space && PETITS.has(bare), strike: i % 2 === 1 });
    }
  }
  // Un titre fait seulement de petits mots reste entièrement en calligraphie.
  if (!words.some((w) => !w.small && !w.space)) words.forEach((w) => (w.small = false));
  // L'espace n'est petit qu'entre deux petits mots, pour ne pas coller la calligraphie.
  words.forEach((w, i) => { if (w.space) w.small = !!(words[i - 1]?.small && words[i + 1]?.small); });
  const out = [];
  for (const { t, small, strike } of words) {
    const last = out.at(-1);
    if (last && last.small === small && last.strike === strike) last.t += t;
    else out.push({ t, small, strike });
  }
  return out;
}

/** Paroles découpées en parties : [{ cue: 'Refrain', text: '…' }] */
export function songParts(text) {
  const parts = [{ cue: '', lines: [] }];
  for (const line of text.trimEnd().split('\n')) {
    const cue = line.match(/^\s*\[(.*)\]\s*$/);
    if (cue) parts.push({ cue: cue[1], lines: [] });
    else parts.at(-1).lines.push(line);
  }
  return parts.map(({ cue, lines }) => ({ cue, text: lines.join('\n').replace(/^\n+|\s+$/g, '') })).filter((p) => p.cue || p.text);
}
