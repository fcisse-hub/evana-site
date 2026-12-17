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
    autrice: 'L’autrice',
    episode: 'Épisode',
    listen: 'Lire et écouter',
    podfic: 'La podfic',
    podficEn: 'Version anglaise, lue par Sabine F. Cissé',
    podficFrSoon: 'La version française arrive bientôt.',
    recitFrAVenir: 'La podfic française des <strong>Chroniques d’Evana</strong> est à venir.',
    readBlog: 'Lire le texte sur JGC Blog (en anglais)',
    published: 'Publié sur JGC Blog le',
    season: 'Saison',
    age: 'Evana',
    previous: 'Épisode précédent',
    next: 'Épisode suivant',
    backHome: 'Retour aux épisodes',
    duration: 'Durée',
    audioUnsupported: 'Votre navigateur ne lit pas ce fichier audio.',
    ebook: 'eBook',
    langNav: 'Langue et lecture',
    lire: 'Lire l\'histoire',
    lireAide: 'Lire l\'histoire, avec la musique.',
    ecouter: 'Écouter la podfic anglaise',
    ecouterAide: 'Écouter l\'histoire lue par Sabine F. Cissé (podfic en anglais).',
    decouvrir: 'Cliquez sur le livre ou le gramophone pour découvrir l\'histoire',
    musiqueCouper: 'Couper la musique',
    musiqueRemettre: 'Remettre la musique',
    musiqueAide: 'La musique « My Unquiet Thought » accompagne la lecture. Cliquez pour la couper ou la remettre.',
    mentions: 'Mentions légales et crédits',
    fermer: 'Fermer',
    defilez: 'Faites défiler',
    aVenir: 'À venir',
    menuOuvrir: 'Ouvrir le menu',
    menuFermer: 'Fermer le menu',
    menuTitre: 'Menu',
    ecranAccueil: 'Écran d’accueil',
    ebookAVenir: 'eBook (à venir)',
    frAVenir: 'FR (à venir)',
    partager: 'Partager cette histoire sur',
    lienCopiePour: 'Lien copié : collez-le dans votre publication {p}.',
    plan: 'Page',
    plansNav: 'Pages de l’histoire',
    tourner: 'Tournez votre téléphone à l’horizontale pour mieux voir l’histoire.',
    finEpisode: 'Fin de l’épisode',
    ecouterJouer: 'Écouter la podfic',
    ecouterPause: 'Mettre en pause',
    couverturePodfic: 'Couverture de la podfic : un diable blanc et doux dans les cheveux rouges d\'Evana, qui se tient au cœur de sa silhouette.',
  },
  en: {
    langName: 'English',
    otherLang: 'Français',
    skip: 'Skip to content',
    episodes: 'The episodes',
    credits: 'Credits and licences',
    autrice: 'The Author',
    episode: 'Episode',
    listen: 'Read and listen',
    podfic: 'The podfic',
    podficEn: 'English version, read by Sabine F. Cissé',
    podficFrSoon: 'The French version is coming soon.',
    recitFrAVenir: 'The French version of <strong>The Chronicle of Evana</strong> is coming soon.',
    readBlog: 'Read the text on JGC Blog',
    published: 'Published on JGC Blog on',
    season: 'Season',
    age: 'Evana',
    previous: 'Previous episode',
    next: 'Next episode',
    backHome: 'Back to the episodes',
    duration: 'Length',
    audioUnsupported: 'Your browser cannot play this audio file.',
    ebook: 'eBook',
    langNav: 'Language and reading',
    lire: 'Read the story',
    lireAide: 'Read the story, with music.',
    ecouter: 'Listen to the podfic',
    ecouterAide: 'Listen to the story read by Sabine F. Cissé (podfic).',
    decouvrir: 'Click on the book or the gramophone to discover the story',
    musiqueCouper: 'Turn the music off',
    musiqueRemettre: 'Turn the music back on',
    musiqueAide: 'The music, “My Unquiet Thought”, comes with the reading. Click to turn it off or back on.',
    mentions: 'Legal notice and credits',
    fermer: 'Close',
    defilez: 'Scroll down',
    aVenir: 'Coming soon',
    menuOuvrir: 'Open the menu',
    menuFermer: 'Close the menu',
    menuTitre: 'Menu',
    ecranAccueil: 'Start screen',
    ebookAVenir: 'eBook (coming soon)',
    frAVenir: 'FR (coming soon)',
    partager: 'Share this story on',
    lienCopiePour: 'Link copied: paste it into your {p} post.',
    plan: 'Page',
    plansNav: 'Pages of the story',
    tourner: 'Turn your phone sideways to see the whole story.',
    finEpisode: 'End of the episode',
    ecouterJouer: 'Play the podfic',
    ecouterPause: 'Pause',
    couverturePodfic: 'Podfic cover: a gentle white devil in Evana\'s red hair, with Evana standing at its heart.',
  },
} as const;

/** Les épisodes, triés dans l'ordre de lecture. */
// Version française cachée tant que le texte et la podfic français ne sont pas prêts (décision de Sabine du 11/12/2026)
export const FR_VISIBLE = true;

export const episodes = [...data.episodes].sort((a, b) => a.ordre - b.ordre);
// épisodes mis en ligne (les autres restent annoncés « à venir », sans page ni podfic)
export const episodesPublies = episodes.filter((e) => e.publie);
export const serie = data.serie;
export type Episode = (typeof episodes)[number];

/** Préfixe d'adresse de chaque langue : le français est à la racine. */
export const base = (lang: Lang) => (lang === 'fr' ? '' : '/en');
export const homeUrl = (lang: Lang) => `${base(lang)}/`;
export const episodesListUrl = (lang: Lang) => `${base(lang)}/episodes/`;
export const episodeUrl = (lang: Lang, slug: string) => `${base(lang)}/episodes/${slug}/`;
export const creditsUrl = (lang: Lang) => `${base(lang)}/credits/`;
export const autriceUrl = (lang: Lang) => (lang === 'fr' ? '/autrice/' : '/en/author/');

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
