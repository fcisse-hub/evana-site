// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // Adresse du site en ligne (GitHub Pages, sous-domaine de sabinefcisse.com).
  site: 'https://evana.sabinefcisse.com',
  // La barre d'outils d'Astro n'existe qu'en aperçu local ; on la masque aussi là,
  // pour juger l'accueil tel que les lectrices le verront.
  devToolbar: { enabled: false },
});
