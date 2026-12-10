// Le récit immersif d'un épisode : le défilement (ou la podfic) fait avancer les plans.
// Chaque plan dit quels calques sont visibles, où regarde la caméra, quels effets jouent.
// Les données viennent de src/data/plans/<episode>.json, passées par l'attribut data-plans.
import Lenis from 'lenis';

type Plan = { debut: number; visibles: string[]; camera: { zoom: number; x: number; y: number }; effets: string[] };

const borne = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const douce = (a: number, b: number, v: number) => { const x = borne((v - a) / (b - a)); return x * x * (3 - 2 * x); };

export function lancerRecit() {
  const racine = document.querySelector<HTMLElement>('.recit');
  if (!racine?.dataset.plans) return;
  const plans: Plan[] = JSON.parse(racine.dataset.plans);
  const n = plans.length;
  const scene = racine.querySelector<HTMLElement>('.scene-recit')!;
  const camera = racine.querySelector<HTMLElement>('.camera')!;
  const calques = Array.from(racine.querySelectorAll<HTMLImageElement>('.calque'));
  const textes = Array.from(racine.querySelectorAll<HTMLElement>('.texte-plan'));
  const voiles = {
    bleu: racine.querySelector<HTMLElement>('.voile.bleu')!,
    noir: racine.querySelector<HTMLElement>('.voile.noir')!,
    vert: racine.querySelector<HTMLElement>('.voile.vert')!,
  };
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') || sessionStorage.getItem('evana-mode') || 'lecture';
  racine.dataset.mode = mode === 'ecoute' ? 'ecoute' : 'lecture';

  // Défilement doux (désactivé si l'appareil demande moins d'animations)
  const lenis = calme ? null : new Lenis({ lerp: 0.085 });

  /* Opacité d'un calque dans un plan, à l'avancée p (0 à 1) du plan. */
  const opacite = (plan: Plan, cle: string, p: number) => {
    const j = plan.visibles.indexOf(cle);
    if (j < 0) return 0;
    if (!plan.effets.includes('sequence') || j === 0) return 1;
    // séquence : les calques suivants recouvrent les précédents au fil du plan
    const q = douce(0.12, 0.82, p) * (plan.visibles.length - 1);
    return borne(q - (j - 1));
  };

  let planCourant = -1;
  const rendre = (g: number) => {
    const i = Math.min(Math.floor(g), n - 1);
    const p = borne(g - i);
    const plan = plans[i];
    const avant = plans[i - 1] ?? plan;
    const tr = i === 0 ? 1 : douce(0, 0.3, p);

    // calques : on passe de l'état du plan précédent (fini) à celui du plan courant
    for (const img of calques) {
      const cle = img.dataset.cle!;
      const a = opacite(avant, cle, 1);
      const b = opacite(plan, cle, p);
      img.style.opacity = String(a + (b - a) * tr);
    }

    // caméra : zoom et cadrage, du plan précédent au plan courant
    const tc = i === 0 ? 1 : douce(0, 0.55, p);
    const z = avant.camera.zoom + (plan.camera.zoom - avant.camera.zoom) * tc;
    const x = avant.camera.x + (plan.camera.x - avant.camera.x) * tc;
    const y = avant.camera.y + (plan.camera.y - avant.camera.y) * tc;
    const marge = (z - 1) * 50;
    const tx = borne(-z * (x - 50), -marge, marge);
    const ty = borne(-z * (y - 50), -marge, marge);
    camera.style.transform = `translate(${tx}%, ${ty}%) scale(${z})`;

    // texte du plan : il arrive, reste, puis s'efface
    textes.forEach((el, k) => {
      if (k !== i) { el.style.opacity = '0'; return; }
      const fin = k === n - 1 ? 1 : 1 - douce(0.84, 0.97, p);
      const o = (k === 0 ? 1 : douce(0.06, 0.2, p)) * fin;
      el.style.opacity = String(o);
      el.style.transform = `translateY(${(1 - o) * 14}px)`;
    });

    // les voiles de couleur (Evana blue, Evana black, Evana green)
    const couleurs = plan.effets.includes('couleurs');
    const cloche = (c: number) => (couleurs ? douce(c - 0.22, c, p) * (1 - douce(c + 0.12, c + 0.34, p)) : 0);
    voiles.bleu.style.opacity = String(cloche(0.3) * 0.9);
    voiles.noir.style.opacity = String(cloche(0.52) * 0.75);
    voiles.vert.style.opacity = String(cloche(0.74) * 0.9);

    if (i !== planCourant) {
      planCourant = i;
      racine.dataset.effets = calme ? '' : plan.effets.join(' ');
    }
    racine.dataset.plan = g < 0.04 ? '0' : String(i + 1);
  };

  /* Avancée dans la scène, de 0 à n, d'après le défilement. */
  const avanceeDefilement = () => {
    const r = scene.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return borne(-r.top / total) * n;
  };
  const hautScene = () => scene.getBoundingClientRect().top + window.scrollY;
  const totalScene = () => scene.offsetHeight - window.innerHeight;

  /* Mode écoute : la podfic mène, la page suit. */
  const podfic = racine.querySelector<HTMLAudioElement>('.podfic-audio')!;
  const lecteur = racine.querySelector<HTMLElement>('.ecoute')!;
  const bouton = racine.querySelector<HTMLButtonElement>('.ecoute-bouton')!;
  const finPodfic = Number(podfic.dataset.fin);
  let suivre = false;
  const avanceePodfic = (t: number) => {
    if (t < plans[0].debut) return 0;
    for (let k = 0; k < n; k++) {
      const fin = k < n - 1 ? plans[k + 1].debut : finPodfic;
      if (t < fin) return k + borne((t - plans[k].debut) / (fin - plans[k].debut));
    }
    return n;
  };
  const etatLecteur = () => {
    const joue = !podfic.paused;
    lecteur.dataset.actif = String(joue);
    bouton.setAttribute('aria-label', joue ? bouton.dataset.pause! : bouton.dataset.jouer!);
  };
  bouton.addEventListener('click', () => {
    if (podfic.paused) { suivre = true; podfic.play().catch(() => {}); } else podfic.pause();
  });
  podfic.addEventListener('play', etatLecteur);
  podfic.addEventListener('pause', etatLecteur);
  podfic.addEventListener('ended', () => {
    suivre = false;
    const apres = racine.querySelector<HTMLElement>('.apres');
    if (apres) lenis ? lenis.scrollTo(apres) : apres.scrollIntoView({ behavior: 'smooth' });
  });
  // si la lectrice reprend la main sur le défilement, la page cesse de suivre la voix
  const reprise = () => { suivre = false; };
  window.addEventListener('wheel', reprise, { passive: true });
  window.addEventListener('touchmove', reprise, { passive: true });

  /* Mode lecture : la musique « Granular Silence », au premier geste (règle des navigateurs). */
  const musique = racine.querySelector<HTMLAudioElement>('.musique-audio')!;
  const coin = racine.querySelector<HTMLButtonElement>('.coin-musique')!;
  musique.volume = 0.5;
  const coupee = () => localStorage.getItem('evana-musique') === 'non';
  const afficherMusique = () => {
    coin.setAttribute('aria-pressed', String(coupee()));
    coin.setAttribute('aria-label', coupee() ? coin.dataset.remettre! : coin.dataset.couper!);
  };
  afficherMusique();
  if (racine.dataset.mode === 'lecture') {
    const demarrer = () => { if (!coupee()) musique.play().catch(() => {}); };
    demarrer(); // marche si le navigateur l'autorise déjà
    const premierGeste = (e: Event) => {
      if ((e.target as HTMLElement).closest('.coin-musique')) return;
      demarrer();
      window.removeEventListener('pointerdown', premierGeste);
      window.removeEventListener('keydown', premierGeste);
    };
    window.addEventListener('pointerdown', premierGeste);
    window.addEventListener('keydown', premierGeste);
    coin.addEventListener('click', () => {
      localStorage.setItem('evana-musique', coupee() ? 'oui' : 'non');
      afficherMusique();
      if (coupee()) musique.pause(); else demarrer();
    });
  }

  /* La boucle : une image par rafraîchissement de l'écran. */
  const boucle = (temps: number) => {
    lenis?.raf(temps);
    if (racine.dataset.mode === 'ecoute') {
      const d = podfic.duration || 1;
      lecteur.style.setProperty('--avancee', `${(podfic.currentTime / d) * 100}%`);
      if (suivre && !podfic.paused) {
        const g = avanceePodfic(podfic.currentTime);
        const y = hautScene() + (g / n) * totalScene();
        lenis ? lenis.scrollTo(y, { immediate: true }) : window.scrollTo(0, y);
      }
    }
    rendre(avanceeDefilement());
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
}
