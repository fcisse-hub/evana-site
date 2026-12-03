// L'accueil : apparition du titre, vent dans les cheveux, feuilles emportées,
// clignement d'Evana au survol, yeux qui s'ouvrent au clic, musique.
import { gsap } from 'gsap';
import sprites from '../data/feuilles-accueil.json';

type Sprite = { t: string; x: number; y: number; w: number; h: number };

const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const tactile = () => window.matchMedia('(hover: none)').matches;

export function lancerAccueil() {
  const racine = document.querySelector<HTMLElement>('.accueil');
  if (!racine) return;
  const calme = reduit();

  apparitionTitre(calme);
  const yeux = regard(racine);
  if (!calme) {
    vent(racine);
    feuilles(racine.querySelector<HTMLCanvasElement>('.feuilles'));
  }
  musique(racine);
  entrees(racine, yeux, calme);
}

/* 1. « Welcome to The Chronicle of Evana », puis la signature en fondu. */
function apparitionTitre(calme: boolean) {
  if (calme) return;
  const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
  tl.from('.accueil .bienvenue', { autoAlpha: 0, y: 10, duration: 1.4 })
    .from('.accueil .nom', { autoAlpha: 0, y: 14, duration: 1.8 }, '-=0.8')
    .from('.accueil .signature', { autoAlpha: 0, duration: 2.2 }, '+=0.3')
    .from('.accueil .entree, .accueil .decouvrir', { autoAlpha: 0, y: 16, duration: 1.4, stagger: 0.25 }, '-=1.2');
}

/* 2. Les yeux : trois images identiques sauf les yeux, superposées. */
function regard(racine: HTMLElement) {
  const mi = racine.querySelectorAll<HTMLElement>('.yeux-mi-clos');
  const ouverts = racine.querySelectorAll<HTMLElement>('.yeux-ouverts');
  let enCours: gsap.core.Timeline | null = null;

  const cligner = () => {
    if (racine.dataset.etat !== 'endormie' || enCours?.isActive()) return;
    enCours = gsap.timeline()
      .to(mi, { opacity: 1, duration: 0.12 })
      .to(ouverts, { opacity: 1, duration: 0.14 })
      .to(ouverts, { opacity: 0, duration: 0.16 }, '+=0.45')
      .to(mi, { opacity: 0, duration: 0.18 }, '+=0.05');
  };
  const ouvrir = (calme: boolean) => {
    racine.dataset.etat = 'eveillee';
    enCours?.kill();
    if (calme) { gsap.set(ouverts, { opacity: 1 }); return; }
    gsap.timeline()
      .to(mi, { opacity: 1, duration: 0.25 })
      .to(ouverts, { opacity: 1, duration: 0.5, ease: 'power1.inOut' });
  };
  return { cligner, ouvrir };
}

/* 3. Le vent dans les cheveux : un souffle SVG qui varie, avec des rafales. */
function vent(racine: HTMLElement) {
  if (window.innerWidth < 720) return; // trop lourd pour un téléphone
  const souffle = racine.querySelector('#vent-souffle');
  const force = racine.querySelector('#vent-force');
  if (!souffle || !force) return;
  const v = { fx: 0.0035, fy: 0.011, force: 10 };
  const maj = () => {
    souffle.setAttribute('baseFrequency', `${v.fx.toFixed(5)} ${v.fy.toFixed(5)}`);
    force.setAttribute('scale', v.force.toFixed(2));
  };
  gsap.to(v, { fx: 0.0048, fy: 0.014, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1, onUpdate: maj });
  const rafale = () => {
    gsap.to(v, {
      force: gsap.utils.random(14, 22), duration: gsap.utils.random(1.2, 2), ease: 'sine.inOut', yoyo: true, repeat: 1,
      onUpdate: maj, onComplete: () => gsap.delayedCall(gsap.utils.random(3, 7), rafale),
    });
  };
  gsap.delayedCall(2.5, rafale);
}

/* 4. Les feuilles emportées par le vent : les feuilles de la planche Firefly de Sabine
      (une seule image transparente, découpée par les coordonnées de feuilles-accueil.json). */
function feuilles(canvas: HTMLCanvasElement | null) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const planche = new Image();
  planche.src = '/images/accueil/feuilles.webp';
  // feuilles vertes et d'automne surtout, épis et brins plus rares
  const poids: Record<string, number> = { v: 3, a: 3, b: 1, l: 1 };
  const tirage = sprites.flatMap((s) => Array(poids[s.t] ?? 1).fill(s));

  let l = 0, h = 0;
  const taille = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    l = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = l * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  taille();
  window.addEventListener('resize', taille);

  type Feuille = { s: Sprite; x: number; y: number; e: number; a: number; va: number; vy: number; phase: number; flip: number };
  const echelle = () => (l < 720 ? 0.32 : 0.45) * (0.7 + Math.random() * 0.6);
  const nouvelle = (debut = false): Feuille => ({
    s: tirage[Math.floor(Math.random() * tirage.length)],
    x: debut ? Math.random() * l : -80 - Math.random() * l * 0.4,
    y: Math.random() * h * 0.85,
    e: echelle(),
    a: Math.random() * Math.PI * 2,
    va: (Math.random() - 0.5) * 0.04,
    vy: (Math.random() - 0.4) * 0.4,
    phase: Math.random() * Math.PI * 2,
    flip: 0.5 + Math.random() * 0.8,
  });
  const nombre = l < 720 ? 10 : 18;
  let liste: Feuille[] = [];

  const dessiner = (f: Feuille, temps: number) => {
    const w = f.s.w * f.e * 2, hh = f.s.h * f.e * 2; // la planche est à 75 %, les coordonnées aussi
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.a);
    ctx.scale(1, Math.cos(temps * 0.0018 * f.flip + f.phase)); // la feuille se retourne dans le vent
    ctx.drawImage(planche, f.s.x, f.s.y, f.s.w, f.s.h, -w / 2, -hh / 2, w, hh);
    ctx.restore();
  };

  let avant = performance.now();
  const boucle = (temps: number) => {
    const dt = Math.min(temps - avant, 50) / 16.7;
    avant = temps;
    const rafale = 1 + Math.max(0, Math.sin(temps * 0.00035)) * 2.2; // le vent forcit puis retombe
    ctx.clearRect(0, 0, l, h);
    for (let i = 0; i < liste.length; i++) {
      const f = liste[i];
      f.x += (1.2 + f.e * 2) * rafale * dt;
      f.y += (f.vy + Math.sin(temps * 0.0015 + f.phase) * 0.6) * dt;
      f.a += f.va * rafale * dt;
      if (f.x > l + 100 || f.y > h + 100 || f.y < -100) liste[i] = nouvelle();
      dessiner(f, temps);
    }
    requestAnimationFrame(boucle);
  };
  planche.decode().then(() => {
    liste = Array.from({ length: nombre }, () => nouvelle(true));
    requestAnimationFrame(boucle);
  }).catch(() => {});
}

/* 5. La musique « Granular Silence » : les navigateurs refusent le son avant un geste,
      elle démarre donc au premier clic, sauf si la lectrice l'a coupée. */
function musique(racine: HTMLElement) {
  const audio = racine.querySelector<HTMLAudioElement>('.musique-audio');
  const bouton = racine.querySelector<HTMLButtonElement>('.coin.musique');
  if (!audio || !bouton) return;
  audio.volume = 0.55;
  const coupee = () => localStorage.getItem('evana-musique') === 'non';
  const afficher = () => {
    const c = coupee();
    bouton.setAttribute('aria-pressed', String(c));
    bouton.setAttribute('aria-label', c ? bouton.dataset.remettre! : bouton.dataset.couper!);
  };
  afficher();

  const demarrer = () => { if (!coupee()) audio.play().catch(() => {}); };
  const premierGeste = (e: Event) => {
    if ((e.target as HTMLElement).closest('.coin.musique')) return;
    demarrer();
    window.removeEventListener('pointerdown', premierGeste);
    window.removeEventListener('keydown', premierGeste);
  };
  window.addEventListener('pointerdown', premierGeste);
  window.addEventListener('keydown', premierGeste);

  bouton.addEventListener('click', () => {
    localStorage.setItem('evana-musique', coupee() ? 'oui' : 'non');
    afficher();
    if (coupee()) audio.pause(); else demarrer();
  });
}

/* 6. Le livre et le tourne-disque : Evana cligne au survol, ouvre les yeux au clic. */
function entrees(racine: HTMLElement, yeux: ReturnType<typeof regard>, calme: boolean) {
  racine.querySelectorAll<HTMLAnchorElement>('.entree').forEach((lien) => {
    if (!calme) {
      lien.addEventListener('pointerenter', () => { if (!tactile()) yeux.cligner(); });
      lien.addEventListener('focus', () => yeux.cligner());
    }
    lien.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // nouvel onglet : on laisse faire
      e.preventDefault();
      sessionStorage.setItem('evana-mode', lien.dataset.mode || 'lecture');
      yeux.ouvrir(calme);
      window.setTimeout(() => { window.location.href = lien.href; }, calme ? 300 : 1700);
    });
  });
}
