# Les chroniques d'Evana · The Chronicle of Evana

Site immersif de la fiction de Sabine F. Cissé, publiée sur JGC Blog de 2017 à 2018 : six épisodes à lire et à écouter (podfic), en français et en anglais.

## Le principe : tout vient d'un seul fichier de données

Le contenu des épisodes n'est écrit dans aucune page. Il vit dans **`src/data/episodes.json`**, et Astro génère toutes les pages à partir de ce fichier au moment de la construction :

```
src/data/episodes.json  ──►  src/i18n.ts (lecture, tri, adresses)
                              │
     ┌────────────────────┬───────┴────────────┬─────────────────────┐
     ▼                    ▼                    ▼                     ▼
IntroView.astro      HomeView.astro       EpisodeView.astro     CreditsView.astro
(accueil immersif)   (liste, 6 cartes)    (1 page par épisode)  (crédits et licences)
     │                    │                    │
     ▼                    ▼                    ▼
/  et  /en/          /episodes/           /episodes/episode-N/  (et /en/…)
```

Une page d'épisode n'existe que parce qu'un épisode existe dans le JSON : `getStaticPaths()` parcourt la liste et crée une route par entrée, dans chaque langue. Ajouter un septième épisode, corriger un titre ou brancher l'audio français ne demande de toucher qu'au fichier de données.

## Le modèle de données

`episodes.json` contient la série (`serie`) et la liste des épisodes (`episodes`). Chaque épisode :

| Champ | Type | Rôle |
|---|---|---|
| `id` | texte | identifiant interne (`ch0` à `ch5`), stable |
| `ordre` | nombre | ordre de lecture ; sert au tri et à la navigation précédent / suivant |
| `slug` | texte | morceau d'adresse (`episode-1`), identique dans les deux langues |
| `titre` | `{ fr, en }` | titres ; l'anglais est validé, le français est une proposition (`titres_fr_valides`) |
| `titre_blog`, `publie_le`, `url_blog` | texte, date ISO, adresse | la publication d'origine sur JGC Blog |
| `couleur` | couleur hexadécimale | teinte de l'épisode, injectée dans la page comme variable CSS `--accent` |
| `saison`, `age_evana` | `{ fr, en }` | repères de la chronologie (saison de l'épisode, âge d'Evana) |
| `resume` | `{ fr, en }` | résumé affiché sur l'accueil et sur la page |
| `image` | `{ src, alt: { fr, en } }` | illustration principale et son texte alternatif dans chaque langue |
| `audio` | `{ en, fr }` | fichiers de la podfic ; `fr: null` tant que la version française n'existe pas |
| `duree_audio` | `{ en, fr }` | durée en secondes, affichée en minutes |

Les champs bilingues ont toujours la même forme `{ fr, en }` : une page reçoit sa langue (`lang`) et lit `champ[lang]`. Quand un audio manque dans une langue (`null`), la page propose l'anglais et l'annonce.

## Structure

```
src/
  data/episodes.json      le contenu (seule source de vérité)
  i18n.ts                 textes d'interface FR/EN, tri, adresses, formats de date et de durée
  layouts/Base.astro      en-tête, bascule de langue (hreflang), pied de page, lien d'évitement
  components/             IntroView, HomeView, EpisodeView, CreditsView (partagés par les deux langues)
  scripts/accueil.ts      animations de l'accueil (GSAP) : titre, vent, feuilles, regard d'Evana, musique
  pages/                  routes françaises (racine) et anglaises (/en/), toutes très courtes
  styles/global.css       direction artistique : palette, typographie, mise en page
public/
  audio/en/               podfic anglaise (6 épisodes finaux)
  images/episodes/        illustrations en WebP, sans métadonnées
  fonts/                  IM Fell English, IM Fell French Canon (titres), Source Serif 4 (texte, la police de Bear and Scarf) ; licence OFL, fichiers joints
```

## Choix techniques
- **Astro (site statique)** : pages HTML produites à l'avance, pas de serveur ni de base de données, hébergement gratuit possible.
- **Français par défaut, anglais sous `/en/`** ; chaque page déclare son équivalent dans l'autre langue (`hreflang`).
- **Accessibilité** : langue déclarée sur chaque page et sur les passages en anglais, lien « Aller au contenu », textes alternatifs bilingues, focus visible, respect de « réduire les animations ».
- **Sobriété** : images en WebP (150 à 200 Ko), audio chargé seulement quand on appuie sur lecture (`preload="none"`).
- **L'accueil** (maquette de Sabine, `wireframes/`) : l'illustration est superposée trois fois (yeux fermés, mi-clos, ouverts) ; seuls les yeux changent, ce qui permet le clignement au survol et l'éveil au clic. Le vent est un filtre SVG (`feTurbulence` + `feDisplacementMap`) appliqué aux cheveux, le visage restant net grâce à un masque. Les feuilles volent dans un `canvas`. Tout s'arrête si l'appareil demande moins d'animations.
- **À venir (sprints 2 et 3)** : calques animés au défilement de la page 1 (GSAP, Lenis), musique continue d'une page à l'autre, polices allégées, mesures Lighthouse et Ecoindex, mise en ligne.

## Commandes

```sh
npm install        # installer
npm run dev        # aperçu local sur http://localhost:4321
npm run build      # construire le site dans dist/
```

## Crédits
Texte, podfic, musique (« My Unquiet Thought ») et direction artistique : Sabine F. Cissé. Illustrations générées avec Adobe Firefly à partir de ses références et de son character sheet. Détails sur la page `/credits/`.

© 2017 à 2026 Sabine F. Cissé · JGC Blog
