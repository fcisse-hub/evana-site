// Le récit immersif d'un épisode : le défilement (ou la podfic) fait avancer les plans.
// Chaque plan dit quels calques sont visibles, où regarde la caméra, quels effets jouent.
// Les données viennent de src/data/plans/<episode>.json, passées par l'attribut data-plans.
import Lenis from 'lenis';

type Camera = { zoom: number; x: number; y: number };
type Plan = { debut: number; visibles: string[]; camera: Camera; effets: string[]; depart_camera?: Camera;
  // cadrage propre au téléphone (écran en portrait) : on n'y voit qu'une bande de l'image 16:9, on la déplace vers l'essentiel
  // fin : panoramique, la caméra glisse ensuite vers ce cadrage pendant le plan
  // depart : point de départ propre au téléphone ; null pour partir simplement du plan précédent
  mobile?: { camera?: Partial<Camera>; fin?: Partial<Camera>; depart?: Camera | null } };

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
  // sobriété : les calques (et la planche de traits) arrivent deux temps avant d'être montrés, pas tous au chargement
  let chargerPlanche = (_i: number) => {};
  // avant la fin du chargement de la page, on ne prend qu'un temps d'avance, pour laisser passer d'abord la première image
  let pageChargee = document.readyState === 'complete';
  const charger = (i: number) => {
    const avance = pageChargee ? 2 : 1;
    for (const img of calques) {
      if (img.dataset.src && Number(img.dataset.des) <= i + avance) { img.src = img.dataset.src; delete img.dataset.src; }
    }
    chargerPlanche(i);
  };
  if (!pageChargee) addEventListener('load', () => { pageChargee = true; charger(Math.max(planCourant, 0)); }, { once: true });
  const textes = Array.from(racine.querySelectorAll<HTMLElement>('.texte-plan'));
  const mouvements: Record<string, { de: string }> = JSON.parse(racine.dataset.mouvements || '{}');
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // écran tactile : pas d'ondulation du blé (trop lourde pour un téléphone, voir le CSS)
  const tactile = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') || sessionStorage.getItem('evana-mode') || 'lecture';
  // pas de podfic dans la langue de la page (français, pour l'instant) : seulement le mode lecture
  racine.dataset.mode = mode === 'ecoute' && racine.dataset.ecoute !== 'non' ? 'ecoute' : 'lecture';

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

  // taille réelle de la caméra (image 16:9 qui couvre l'écran), relue quand l'écran change
  let largeurCamera = camera.offsetWidth || innerWidth, hauteurCamera = camera.offsetHeight || innerHeight;
  let portrait = innerWidth < innerHeight;
  addEventListener('resize', () => { largeurCamera = camera.offsetWidth || innerWidth; hauteurCamera = camera.offsetHeight || innerHeight; portrait = innerWidth < innerHeight; });
  const cadrage = (pl: Plan): Camera => (portrait && pl.mobile?.camera ? { ...pl.camera, ...pl.mobile.camera } : pl.camera);
  const cadrageFin = (pl: Plan): Camera => (portrait && pl.mobile?.fin ? { ...cadrage(pl), ...pl.mobile.fin } : cadrage(pl));

  const pointsPages = Array.from(racine.querySelectorAll<HTMLButtonElement>('.pages-recit button'));
  const compteurPage = racine.querySelector<HTMLElement>('.pages-courante');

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
      // calques qui entrent en mouvement : monsieur Evans monte du bas, la foule descend du haut
      const m = mouvements[cle];
      if (m) {
        const arrive = plan.visibles.includes(cle) && !avant.visibles.includes(cle);
        const reste = arrive ? 1 - douce(0, 0.7, p) : 0;
        img.style.translate = `0 ${(m.de === 'bas' ? 55 : -45) * reste}%`;
      }
    }

    // caméra : zoom et cadrage, du plan précédent au plan courant
    // un plan peut partir d'un cadrage à lui (ex. 2.5 : du gros plan, on recule)
    // sur téléphone (portrait), un plan peut avoir son propre cadrage, voire un panoramique
    const vise = cadrage(plan), fin = cadrageFin(plan);
    const departPlan = portrait && plan.mobile && 'depart' in plan.mobile ? plan.mobile.depart ?? undefined : plan.depart_camera;
    const depart = departPlan ?? cadrageFin(avant);
    const tc = i === 0 ? 1 : douce(0, departPlan ? 0.8 : 0.55, p);
    const tf = douce(0.35, 0.95, p);
    const z = depart.zoom + (vise.zoom - depart.zoom) * tc + (fin.zoom - vise.zoom) * tf;
    const x = depart.x + (vise.x - depart.x) * tc + (fin.x - vise.x) * tf;
    const y = depart.y + (vise.y - depart.y) * tc + (fin.y - vise.y) * tf;
    // jusqu'où la caméra peut glisser sans montrer de bord : dépend de la place de l'image autour de l'écran
    const margeX = Math.max(0, 50 * (z - innerWidth / largeurCamera));
    const margeY = Math.max(0, 50 * (z - innerHeight / hauteurCamera));
    const tx = borne(-z * (x - 50), -margeX, margeX);
    const ty = borne(-z * (y - 50), -margeY, margeY);
    camera.style.transform = `translate(${tx}%, ${ty}%) scale(${z})`;

    // texte du plan : il arrive, reste, puis s'efface
    textes.forEach((el, k) => {
      if (k !== i) { el.style.opacity = '0'; return; }
      const fin = k === n - 1 ? 1 : 1 - douce(0.84, 0.97, p);
      const o = (k === 0 ? 1 : douce(0.06, 0.2, p)) * fin;
      el.style.opacity = String(o);
      el.style.transform = `translateY(${(1 - o) * 14}px)`;
    });

    if (i !== planCourant) {
      planCourant = i;
      charger(i);
      // points des pages : le point du temps en cours est cerclé
      pointsPages.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      if (compteurPage) compteurPage.textContent = String(i + 1);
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
  // un point des pages : on va à ce temps du récit (en mode écoute, la voix y va aussi)
  pointsPages.forEach((b) => b.addEventListener('click', () => {
    const k = Number(b.dataset.k);
    if (racine.dataset.mode === 'ecoute' && !podfic.paused) { podfic.currentTime = plans[k].debut; return; }
    const y = hautScene() + ((k + 0.35) / n) * totalScene();
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : window.scrollTo({ top: y, behavior: calme ? 'auto' : 'smooth' });
  }));

  // si la lectrice reprend la main sur le défilement, la page cesse de suivre la voix
  const reprise = () => { suivre = false; };
  window.addEventListener('wheel', reprise, { passive: true });
  window.addEventListener('touchmove', reprise, { passive: true });

  /* Mode lecture : la musique « My Unquiet Thought », au premier geste (règle des navigateurs). */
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
    // au tout premier geste, où qu'il soit (sur téléphone, c'est la fin du toucher qui compte)
    const gestes = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
    const arreterDEcouter = () => gestes.forEach((g) => window.removeEventListener(g, premierGeste));
    const premierGeste = (e: Event) => {
      if ((e.target as HTMLElement).closest('.coin-musique')) return;
      if (coupee() || !musique.paused) return arreterDEcouter();
      musique.play().then(arreterDEcouter).catch(() => {});
    };
    gestes.forEach((g) => window.addEventListener(g, premierGeste, { passive: true }));
    coin.addEventListener('click', () => {
      localStorage.setItem('evana-musique', coupee() ? 'oui' : 'non');
      afficherMusique();
      if (coupee()) musique.pause(); else demarrer();
    });
  }

  /* Chaleur et vent : le filtre « souffle » ondule ; plus fort pour le vent du plan 2.9. */
  const bruit = racine.querySelector('#souffle-bruit');
  const force = racine.querySelector('#souffle-force');
  const souffler = (temps: number) => {
    const e = racine.dataset.effets || '';
    if (!bruit || !force || (!e.includes('ble') && !e.includes('vent'))) return;
    const vent = e.includes('vent');
    const fx = (vent ? 0.006 : 0.004) + Math.sin(temps * 0.0004) * 0.0012;
    const fy = (vent ? 0.012 : 0.03) + Math.cos(temps * 0.0003) * 0.004;
    bruit.setAttribute('baseFrequency', `${fx.toFixed(5)} ${fy.toFixed(5)}`);
    force.setAttribute('scale', String(vent ? 9 + Math.sin(temps * 0.0011) * 4 : 3.5));
  };

  /* Plan 2.6 : des traits bleus, noirs et verts qui changent à chaque image, comme un stop-motion à 12 images par seconde
     (provisoire : traits dessinés en code ; ensuite, ceux de la planche Firefly de Sabine). */
  const toile = racine.querySelector<HTMLCanvasElement>('canvas.traits');
  const ctx = toile?.getContext('2d') ?? null;
  const couleurs = ['#1E2F5C', '#2E4F8A', '#0A0A0C', '#16201A', '#2F5A2C', '#557A3A', '#9DB4D6', '#9FB59A'];
  // la planche Firefly de Sabine : chaque trait est découpé par sa boîte (x, y, w, h)
  type Boite = { x: number; y: number; w: number; h: number };
  const boites: Boite[] = racine.dataset.traits ? JSON.parse(racine.dataset.traits) : [];
  const planche = new Image();
  let plancheOk = false;
  const indexTraits = plans.findIndex((p) => p.effets.includes('traits'));
  chargerPlanche = (i: number) => {
    if (planche.src || !boites.length || !racine.dataset.traitsImage || i + 2 < indexTraits) return;
    planche.src = racine.dataset.traitsImage;
    planche.decode().then(() => { plancheOk = true; }).catch(() => {});
  };
  chargerPlanche(Math.max(planCourant, 0));
  let derniereImage = 0;
  const traits = (temps: number) => {
    if (!toile || !ctx || !(racine.dataset.effets || '').includes('traits')) return;
    if (temps - derniereImage < 1000 / 12) return;
    derniereImage = temps;
    const l = (toile.width = toile.clientWidth), h = (toile.height = toile.clientHeight);
    const aleat = (a: number, b: number) => a + Math.random() * (b - a);
    if (plancheOk) {
      const nombre = Math.round(aleat(12, 20));
      const echelle = Math.min(l, h) / 720;
      for (let k = 0; k < nombre; k++) {
        const b = boites[Math.floor(Math.random() * boites.length)];
        const e = echelle * aleat(0.35, 0.85);
        ctx.save();
        ctx.globalAlpha = aleat(0.4, 0.8);
        ctx.translate(aleat(0, l), aleat(0, h));
        ctx.rotate(aleat(-0.9, 0.9));
        ctx.drawImage(planche, b.x, b.y, b.w, b.h, (-b.w * e) / 2, (-b.h * e) / 2, b.w * e, b.h * e);
        ctx.restore();
      }
      return;
    }
    const nombre = Math.round(aleat(14, 26));
    for (let k = 0; k < nombre; k++) {
      ctx.save();
      ctx.globalAlpha = aleat(0.35, 0.85);
      ctx.strokeStyle = ctx.fillStyle = couleurs[Math.floor(Math.random() * couleurs.length)];
      const x = aleat(0, l), y = aleat(0, h), t = aleat(0.6, 1.6) * Math.min(l, h) * 0.06;
      const genre = Math.random();
      ctx.translate(x, y);
      ctx.rotate(aleat(-1.2, 1.2));
      if (genre < 0.4) {           // coup de pinceau sec
        ctx.lineCap = 'round';
        for (let f = 0; f < 6; f++) { ctx.lineWidth = aleat(1, 4); ctx.beginPath(); ctx.moveTo(-t, aleat(-t * 0.15, t * 0.15)); ctx.quadraticCurveTo(0, aleat(-t * 0.5, t * 0.5), t, aleat(-t * 0.15, t * 0.15)); ctx.stroke(); }
      } else if (genre < 0.6) {    // gribouillis
        ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0);
        for (let f = 0; f < 9; f++) ctx.lineTo(aleat(-t, t), aleat(-t * 0.6, t * 0.6));
        ctx.stroke();
      } else if (genre < 0.75) {   // petite croix
        ctx.lineWidth = 1.5; const c = t * 0.18;
        ctx.beginPath(); ctx.moveTo(-c, -c); ctx.lineTo(c, c); ctx.moveTo(c, -c); ctx.lineTo(-c, c); ctx.stroke();
      } else {                     // tache
        ctx.beginPath(); ctx.ellipse(0, 0, t * aleat(0.2, 0.5), t * aleat(0.1, 0.3), 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  };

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
    if (!calme) { if (!tactile) souffler(temps); traits(temps); }
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);

  /* « Tournez votre téléphone » : la bulle s'affiche quelques secondes, puis se replie ; on la rouvre en touchant l'icône */
  const tourner = racine.querySelector<HTMLButtonElement>('.tourner');
  if (tourner) {
    const ouvrir = (oui: boolean) => { tourner.toggleAttribute('data-ouvert', oui); tourner.setAttribute('aria-expanded', String(oui)); };
    let minuteur = setTimeout(() => ouvrir(false), 6000);
    tourner.addEventListener('click', () => {
      clearTimeout(minuteur);
      const oui = !tourner.hasAttribute('data-ouvert');
      ouvrir(oui);
      if (oui) minuteur = setTimeout(() => ouvrir(false), 6000);
    });
  }
}
