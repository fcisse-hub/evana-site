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
  prologue(racine);
  entrees(racine, yeux, calme);
  if (!calme) {
    inclinaisonLivre(racine.querySelector<HTMLElement>('.entree.livre'));
    feuilleter(racine.querySelector<HTMLElement>('.entree.livre'));
    notesGramophone(racine.querySelector<HTMLElement>('.entree.gramophone'));
  }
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

/* 2. Les yeux : trois images identiques sauf les yeux, superposées.
      Survol du livre ou du disque : elle ouvre les yeux (et cligne de temps en temps).
      Le curseur s'en va : elle les referme. Clic : ils restent ouverts. */
function regard(racine: HTMLElement) {
  const mi = racine.querySelectorAll<HTMLElement>('.yeux-mi-clos');
  const ouverts = racine.querySelectorAll<HTMLElement>('.yeux-ouverts');
  let anim: gsap.core.Timeline | null = null;
  let clignement: gsap.core.Tween | null = null;
  let fermeture: number | undefined;
  const eveillee = () => racine.dataset.etat === 'eveillee';

  const cligner = () => {
    if (racine.dataset.etat !== 'regarde') return;
    anim = gsap.timeline()
      .to(ouverts, { opacity: 0, duration: 0.07 })
      .to(mi, { opacity: 0, duration: 0.06 })
      .to(mi, { opacity: 1, duration: 0.08 }, '+=0.05')
      .to(ouverts, { opacity: 1, duration: 0.1 });
    clignement = gsap.delayedCall(gsap.utils.random(2.8, 5), cligner);
  };
  const regarder = () => {
    window.clearTimeout(fermeture);
    if (eveillee() || racine.dataset.etat === 'regarde') return;
    racine.dataset.etat = 'regarde';
    anim?.kill(); clignement?.kill();
    anim = gsap.timeline()
      .to(mi, { opacity: 1, duration: 0.16 })
      .to(ouverts, { opacity: 1, duration: 0.22, ease: 'power1.out' });
    clignement = gsap.delayedCall(gsap.utils.random(2.5, 4), cligner);
  };
  // petit délai : passer du livre au disque ne lui fait pas fermer les yeux
  const fermer = () => {
    if (eveillee()) return;
    window.clearTimeout(fermeture);
    fermeture = window.setTimeout(() => {
      if (eveillee()) return;
      racine.dataset.etat = 'endormie';
      anim?.kill(); clignement?.kill();
      anim = gsap.timeline()
        .to(ouverts, { opacity: 0, duration: 0.28, ease: 'power1.in' })
        .to(mi, { opacity: 0, duration: 0.32 }, '+=0.05');
    }, 220);
  };
  const ouvrir = (calme: boolean) => {
    window.clearTimeout(fermeture);
    racine.dataset.etat = 'eveillee';
    anim?.kill(); clignement?.kill();
    if (calme) { gsap.set([mi, ouverts], { opacity: 1 }); return; }
    gsap.timeline()
      .to(mi, { opacity: 1, duration: 0.2 })
      .to(ouverts, { opacity: 1, duration: 0.4, ease: 'power1.inOut' });
  };
  return { regarder, fermer, ouvrir };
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

/* 5. La musique « My Unquiet Thought » : les navigateurs refusent le son avant un geste,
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
  // on tente tout de suite (certains navigateurs l'acceptent quand on revient sur le site),
  // sinon au tout premier geste, où qu'il soit : clic, toucher (fin du toucher sur téléphone) ou touche
  const gestes = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  const arreterDEcouter = () => gestes.forEach((g) => window.removeEventListener(g, premierGeste));
  const premierGeste = (e: Event) => {
    if ((e.target as HTMLElement).closest('.coin.musique')) return;
    if (coupee()) return arreterDEcouter();
    audio.play().then(arreterDEcouter).catch(() => {});
  };
  gestes.forEach((g) => window.addEventListener(g, premierGeste, { passive: true }));
  if (!coupee()) audio.play().then(arreterDEcouter).catch(() => {});

  bouton.addEventListener('click', () => {
    localStorage.setItem('evana-musique', coupee() ? 'oui' : 'non');
    afficher();
    if (coupee()) audio.pause(); else demarrer();
  });
}

/* 6. Le livre et le tourne-disque : Evana ouvre les yeux au survol, les referme quand on s'en va,
      et les garde ouverts au clic. */
function entrees(racine: HTMLElement, yeux: ReturnType<typeof regard>, calme: boolean) {
  racine.querySelectorAll<HTMLAnchorElement>('.entree').forEach((lien) => {
    if (!calme) {
      lien.addEventListener('pointerenter', () => { if (!tactile()) yeux.regarder(); });
      lien.addEventListener('pointerleave', () => { if (!tactile()) yeux.fermer(); });
      lien.addEventListener('focus', () => yeux.regarder());
      lien.addEventListener('blur', () => yeux.fermer());
    }
    lien.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // nouvel onglet : on laisse faire
      e.preventDefault();
      sessionStorage.setItem('evana-mode', lien.dataset.mode || 'lecture');
      lien.classList.add('choisie'); // le livre reste ouvert, le gramophone continue de chanter
      yeux.ouvrir(calme);
      window.setTimeout(() => { window.location.href = lien.href; }, calme ? 300 : 1700);
    });
  });
}

/* 7. Le livre pivote vers le curseur, à gauche ou à droite, tant qu'il est survolé. */
function inclinaisonLivre(lien: HTMLElement | null) {
  const livre = lien?.querySelector<HTMLElement>('.livre-3d');
  if (!lien || !livre || tactile()) return;
  lien.addEventListener('pointermove', (e) => {
    const r = lien.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    livre.style.setProperty('--ry', `${(px * 22).toFixed(1)}deg`);
    livre.style.setProperty('--rx', `${(-py * 14 + 6).toFixed(1)}deg`);
  });
  lien.addEventListener('pointerleave', () => {
    if (lien.classList.contains('choisie')) return;
    livre.style.setProperty('--ry', '0deg');
    livre.style.setProperty('--rx', '0deg');
  });
}

/* 8. Des notes s'échappent du pavillon et s'envolent avec le vent ; plus nombreuses au survol. */
function notesGramophone(lien: HTMLElement | null) {
  const zone = lien?.querySelector<HTMLElement>('.notes');
  if (!lien || !zone) return;
  const formes = [
    // croche
    '<svg viewBox="0 0 20 30"><path d="M7 24a4.2 3.3-20 1 1-1.8-2.9V3l9 3.2v4.2L7.6 8z"/></svg>',
    // deux croches liées
    '<svg viewBox="0 0 30 30"><path d="M8 24a4 3.2-20 1 1-1.8-2.8V5L24 1v19.2a4 3.2-20 1 1-1.8-2.8V7.2L8 10.4z"/></svg>',
    // noire
    '<svg viewBox="0 0 16 30"><path d="M8 24a4.2 3.3-20 1 1-1.8-2.9V2H8z"/></svg>',
  ];
  let survol = false;
  lien.addEventListener('pointerenter', () => { survol = true; });
  lien.addEventListener('pointerleave', () => { survol = false; });
  lien.addEventListener('focus', () => { survol = true; });
  lien.addEventListener('blur', () => { survol = false; });

  const lancer = () => {
    const actif = survol || lien.classList.contains('choisie');
    zone.insertAdjacentHTML('beforeend', formes[Math.floor(Math.random() * formes.length)]);
    const note = zone.lastElementChild as SVGElement;
    const t = gsap.utils.random(0.7, 1.25);
    gsap.set(note, { scale: t, xPercent: -50, yPercent: -50 });
    gsap.timeline({ onComplete: () => note.remove() })
      .to(note, { opacity: actif ? 0.95 : 0.6, duration: 0.5 })
      .to(note, { x: gsap.utils.random(70, 170), y: gsap.utils.random(-110, -40), rotation: gsap.utils.random(-25, 35), duration: gsap.utils.random(3, 4.2), ease: 'sine.out' }, 0)
      .to(note, { opacity: 0, duration: 1.2 }, '-=1.2');
    gsap.delayedCall(actif ? gsap.utils.random(0.25, 0.5) : gsap.utils.random(1.4, 2.4), lancer);
  };
  gsap.delayedCall(1.5, lancer);
}

/* 9. La page qui tourne : quatre dessins enchaînés comme une animation dessinée à la main,
      puis une pause, tant que le livre est ouvert. */
function feuilleter(lien: HTMLElement | null) {
  const cadres = lien ? Array.from(lien.querySelectorAll<HTMLElement>('.cadre-page')) : [];
  if (!lien || !cadres.length) return;
  let minuteur: number | undefined;
  let actif = false;
  const montrer = (n: number) => cadres.forEach((c, i) => c.classList.toggle('actif', i === n));
  const boucle = (n: number) => {
    if (!actif) return;
    montrer(n);
    const fin = n >= cadres.length;
    minuteur = window.setTimeout(() => boucle(fin ? 0 : n + 1), fin ? 1100 : 120);
  };
  const demarrer = () => {
    if (actif) return;
    actif = true;
    minuteur = window.setTimeout(() => boucle(0), 650); // le temps que le livre s'ouvre
  };
  const arreter = () => {
    if (lien.classList.contains('choisie')) return;
    actif = false;
    window.clearTimeout(minuteur);
    montrer(-1);
  };
  lien.addEventListener('pointerenter', demarrer);
  lien.addEventListener('focus', demarrer);
  lien.addEventListener('pointerleave', arreter);
  lien.addEventListener('blur', arreter);
  lien.addEventListener('click', demarrer);
}

/* 10. Le prologue : un panneau (dialog natif : la touche Échap et le focus sont gérés par le navigateur). */
function prologue(racine: HTMLElement) {
  const panneau = racine.querySelector<HTMLDialogElement>('#prologue');
  const bouton = racine.querySelector<HTMLButtonElement>('.lien-prologue');
  if (!panneau || !bouton) return;
  bouton.addEventListener('click', () => panneau.showModal());
  panneau.querySelector('.prologue-fermer')?.addEventListener('click', () => panneau.close());
  // un clic en dehors du panneau le referme
  panneau.addEventListener('click', (e) => {
    const r = panneau.getBoundingClientRect();
    if (e.clientX > r.right || e.clientX < r.left || e.clientY < r.top || e.clientY > r.bottom) panneau.close();
  });
}
