// Textes de l'interface, en français et en anglais.
// Le contenu des épisodes, lui, vient tout entier de src/data/episodes.json.
import data from './data/episodes.json';

export type Lang = 'fr' | 'en';
export const LANGS: Lang[] = ['fr', 'en'];

export const ui = {
  fr: {
    langName: 'Français',
    otherLang: 'English',
    skip: 'Aller au contenu',
    episodes: 'Les épisodes',
    credits: 'Crédits et licences',
    episode: 'Épisode',
    listen: 'Lire et écouter',
    podfic: 'La podfic',
    podficEn: 'Version anglaise, lue par Sabine F. Cissé',
    podficFrSoon: 'La version française arrive bientôt.',
    readBlog: 'Lire le texte sur JGC Blog (en anglais)',
    published: 'Publié sur JGC Blog le',
    season: 'Saison',
    age: 'Evana',
    previous: 'Épisode précédent',
    next: 'Épisode suivant',
    backHome: 'Retour aux épisodes',
    duration: 'Durée',
    audioUnsupported: 'Votre navigateur ne lit pas ce fichier audio.',
  },
  en: {
    langName: 'English',
    otherLang: 'Français',
    skip: 'Skip to content',
    episodes: 'The episodes',
    credits: 'Credits and licences',
    episode: 'Episode',
    listen: 'Read and listen',
    podfic: 'The podfic',
    podficEn: 'English version, read by Sabine F. Cissé',
    podficFrSoon: 'The French version is coming soon.',
    readBlog: 'Read the text on JGC Blog',
    published: 'Published on JGC Blog on',
    season: 'Season',
    age: 'Evana',
    previous: 'Previous episode',
    next: 'Next episode',
    backHome: 'Back to the episodes',
    duration: 'Length',
    audioUnsupported: 'Your browser cannot play this audio file.',
  },
} as const;

/** Les épisodes, triés dans l'ordre de lecture. */
export const episodes = [...data.episodes].sort((a, b) => a.ordre - b.ordre);
export const serie = data.serie;
export type Episode = (typeof episodes)[number];

/** Préfixe d'adresse de chaque langue : le français est à la racine. */
export const base = (lang: Lang) => (lang === 'fr' ? '' : '/en');
export const homeUrl = (lang: Lang) => `${base(lang)}/`;
export const episodeUrl = (lang: Lang, slug: string) => `${base(lang)}/episodes/${slug}/`;
export const creditsUrl = (lang: Lang) => `${base(lang)}/credits/`;

export const duree = (secondes: number | null) => {
  if (!secondes) return '';
  const m = Math.floor(secondes / 60);
  const s = String(secondes % 60).padStart(2, '0');
  return `${m} min ${s}`;
};

export const dateLongue = (iso: string, lang: Lang) =>
  new Date(iso + 'T12:00:00').toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
