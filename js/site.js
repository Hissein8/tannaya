/* Tannaya : la page suit une seule horloge (temps.js). Le défilement donne l'heure ; l'heure règle le décor (scene.js). */
(() => {
gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], racine = document.documentElement;
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, large = matchMedia('(min-aspect-ratio: 1/1)');
const { borne, mel, doux, rampe } = Temps;

/* défilement doux */
const lenis = window.lenis = calme ? null : new Lenis({ lerp: .11 });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0) }

/* ------------------------------------------------------------------ le décor en relief ; sans carte graphique, les photos restent en place */
const decor3D = window.decor = Scene($('#decor'), calme), nom = { v: 0 }; let pret = false;
if (decor3D) {
  racine.classList.add('attente');
  decor3D.perdu(() => { pret = false; racine.classList.remove('avec-gl', 'attente', 'gl-seul'); racine.classList.add('sans-gl'); affiches() });
} else racine.classList.add('sans-gl');
/* sans relief, les vidéos montrent leur première image en attendant */
function affiches() { $$('video[data-film]').forEach(v => v.poster = `img/${v.dataset.film}-debut.webp`) }
if (!decor3D) affiches();

/* étoiles et lanternes de l'arrivée, pour la version sans relief */
function hasard(a) { return () => (a = a * 16807 % 2147483647) / 2147483647 }
function decorSimple() {
  const c = $('.etoiles'), l = c.offsetWidth, h = c.offsetHeight, k = Math.min(devicePixelRatio, 2), g = c.getContext('2d'), r = hasard(7), bas = .5; c.width = l * k; c.height = h * k; g.scale(k, k);
  for (let i = 0; i < 520; i++) { const y = r() ** 1.25 * bas, f = 1 - y / bas; g.globalAlpha = (.25 + r() * .75) * Math.min(1, f * 2.2); g.fillStyle = r() > .8 ? '#ffe2b8' : '#e9eeff'; g.beginPath(); g.arc(r() * l, y * h, .35 + r() ** 6 * 1.5, 0, 7); g.fill() }
  const p = large.matches ? [[10.4, 64], [15.8, 64], [80.9, 64], [93.1, 63.6], [38.6, 79.5], [55.5, 79.5], [26.6, 67.4], [32.1, 68.2], [37.9, 69], [44, 70]] : [[24.9, 66.3], [74.7, 66.5], [38.8, 74.8], [59.8, 75.2]];
  $('.lueurs').innerHTML = p.map(([x, y]) => `<i style="left:${x}%;top:${y}%"></i>`).join('');
}

/* ------------------------------------------------------------------ l'horloge : [avancement dans l'écran, heure] */
const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m };
const reperes = [
  ['arrivee', [[0, '18:40'], [1, '20:10']]], ['feu', [[0, '21:00'], [1, '22:25']]], ['etoiles', [[0, '22:45'], [1, '23:30']]],
  ['cases', [[0, '23:45'], [.4, '24:30'], [.6, '27:20'], [.68, '28:35'], [.95, '30:25'], [1, '30:30']]], ['maree', [[0, '30:40'], [1, '30:55']]], ['pirogue', [[0, '31:00'], [1, '32:30']]],
  ['matieres', [[0, '34:00'], [1, '35:55']]], ['table', [[0, '36:30'], [1, '37:30']]], ['route', [[0, '40:10'], [1, '42:30']]], ['reserver', [[0, '42:40'], [1, '42:40']]],
].map(([id, p]) => ({ id, e: $('#' + id), p: p.map(([a, h]) => [a, min(h)]) }));
let bornes = [];
function mesurer() { bornes = reperes.map(r => { const y = r.e.getBoundingClientRect().top + scrollY; return { ...r, y, f: y + Math.max(1, r.e.offsetHeight - innerHeight) } }) }
function lire(p, x) { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return mel(a[1], b[1], borne((x - a[0]) / (b[0] - a[0]))) }

const pas = { p: 0 }, essai = { k: 0, t: 1840, y: 0 }, resa = { d: 0, but: 0 }; let choix = 'eau';      // porte de la case ; curseur de marée ; nuits qui passent
/* où en est-on ? moment courant, moment suivant, et avancement du passage entre les deux */
function etat(y = scrollY) {
  let i = 0; while (i < bornes.length - 1 && y >= bornes[i + 1].y) i++;
  const b = bornes[i], s = bornes[i + 1], q = s && y > b.f ? borne((y - b.f) / (s.y - b.f)) : 0;
  let T = lire(b.p, (y - b.y) / (b.f - b.y)); if (q) T = mel(b.p.at(-1)[1], s.p[0][1], q);
  if (b.id === 'maree') T = mel(T, essai.t, essai.k); if (b.id === 'reserver') T += resa.d;
  const u = (y - b.y) / innerHeight, m = (r, p, u) => ({ nom: r.id, p, u, T, porte: r.id === 'cases' ? (p ? pas.p : 0) : 0, choix });
  return { i, T, q, a: m(b, borne((y - b.y) / (b.f - b.y)), u), b: q ? m(s, 0, q - 1) : null };
}

/* ------------------------------------------------------------------ passages : chacun part d'un élément de l'image */
const centreDe = s => { const r = $(s).getBoundingClientRect(); return [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, r.width / 2 / innerHeight] };
const entre2 = (a, b, q) => [mel(a[0], b[0], q), mel(a[1], b[1], q)];
const PASSAGES = {
  arrivee: q => ({ type: 'cercle', centre: entre2(decor3D.lanterne(), decor3D.foyerFeu(), doux(q)), irr: .5, flou: .02, bord: [1, .46, .13] }),       // une lanterne du ponton devient le feu
  feu: () => ({ type: 'leve' }),                                                                                                                    // les étincelles montent, on lève la tête
  etoiles: q => ({ type: 'cercle', centre: entre2([ciel.bet[0] / innerWidth, ciel.bet[1] / innerHeight - q], decor3D.lampe(), doux(q)), irr: .05, flou: .05, bord: [.55, .30, .12] }),   // Bételgeuse devient la lampe de chevet
  cases: () => ({ type: 'fondu' }),                                                                                                                 // même mer, même soleil : rien ne coupe
  maree: () => ({ type: 'brume', bord: [.93, .83, .77] }), pirogue: () => ({ type: 'brume', bord: [.905, .925, .965] }),                            // la brume du matin, puis la lumière blanche
  matieres: () => { const [x, y, r] = centreDe('.midi'); return { type: 'cercle', centre: [x, y], r0: r, flou: .002 } },                            // le dernier rond devient le soleil de midi
  table: q => { const [x, y] = centreDe('#voiture'); return { type: 'cercle', inverse: true, centre: entre2([.5, .5], [x, y], doux(borne(q * 1.3))), flou: .003 } },   // le soleil se referme sur la voiture
  route: () => { const [x, y] = centreDe('#villes .arrivee-ici'); return { type: 'cercle', centre: [x, y], irr: .10, flou: .012, bord: [.9, .48, .18] } }    // on entre dans la carte, on est arrivé
};

/* ------------------------------------------------------------------ souris, inclinaison du téléphone, ou léger balancement */
const regard = { x: 0, y: 0, bx: 0, by: 0, vivant: false };
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { regard.vivant = true; regard.bx = e.clientX / innerWidth * 2 - 1; regard.by = e.clientY / innerHeight * 2 - 1 }, { passive: true });
else if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) { let r = null; addEventListener('deviceorientation', e => { if (e.gamma === null) return; r = r ? [mel(r[0], e.gamma, .01), mel(r[1], e.beta, .01)] : [e.gamma, e.beta]; regard.vivant = true; regard.bx = borne((e.gamma - r[0]) / 18, -1, 1); regard.by = borne((e.beta - r[1]) / 18, -1, 1) }) }

/* ------------------------------------------------------------------ une image */
const BARRE = { matieres: '', table: '#ffc34d', route: '', reserver: '#151d44' }, SOMBRE = new Set(['matieres', 'table', 'route']);
const hex = (a, b, p) => '#' + [1, 3, 5].map(i => Math.round(mel(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), p)).toString(16).padStart(2, '0')).join('');
const COULEURS = { arrivee: h => hex('#4f6d9c', '#0a1030', Temps.nuit(h)), feu: () => '#0b1230', etoiles: () => '#050818', cases: () => '#0d1538', maree: h => hex(hex('#0a1230', '#4a6196', Temps.jour(h)), '#2f6cb4', Temps.midi(h)), pirogue: () => '#4a5a50', matieres: () => '#e7ecf6', table: () => '#ffc34d', route: h => hex('#7fb0ca', '#7079ab', borne((h - 16.2) / 2.3)), reserver: h => hex('#2a3868', '#0b1132', Temps.nuit(h)) };
const barre = $('.barre'), teinte = $('meta[name=theme-color]'); let affichee = '', couleur = '', saut = null, T = 1120;
const ecrire = (h, m, v) => { const [a, b] = Temps.ecrire(v); h.textContent = a; m.textContent = b };
const opacites = new Map(), opacite = (e, v) => { v = +v.toFixed(3); if (opacites.get(e) !== v) { opacites.set(e, v); e.style.opacity = v === 1 ? '' : v } };

function image(t) {
  if (!bornes.length) return;
  if (essai.k && !essai.fin && Math.abs(scrollY - essai.y) > innerHeight * .1) { essai.fin = true; gsap.to(essai, { k: 0, duration: 1.1, ease: 'power2.inOut', overwrite: true }) }   // on reprend le défilement : l'heure revient
  const e = etat(), ici = bornes[e.q > .55 ? e.i + 1 : e.i]; T = saut ? saut.T : e.T;
  // l'heure affichée avance de 5 en 5 minutes, sauf quand on la règle soi-même
  const lu = e.a.nom === 'maree' && essai.k > .5 ? Math.round(T) : Math.round(T / 5) * 5; if (lu !== affichee) { affichee = lu; ecrire($('#heure'), $('#minute'), lu); if (saut) ecrire($('#ph'), $('#pm'), lu) }
  const f = BARRE[ici.id]; barre.classList.toggle('jour', !saut && (SOMBRE.has(ici.id) || (e.a.nom === 'maree' && e.q > .28 && e.q < .74) || (e.a.nom === 'pirogue' && e.q > .28))); barre.classList.toggle('plein', !!f && !saut && scrollY > ici.y + 24 && !(ici.id === 'table' && e.q > .04)); if (f) barre.style.setProperty('--fond', f); barre.classList.toggle('descendu', scrollY > innerHeight * .9);
  const c = COULEURS[ici.id](Temps.heure(T)); if (c !== couleur) { couleur = c; teinte.content = c }
  // les textes s'effacent en sortant et arrivent une fois le décor en place
  bornes.forEach((b, i) => opacite(b.e, i === e.i ? 1 - doux(borne(e.q * (b.id === 'route' ? 2.8 : 1.9))) : i === e.i + 1 && e.q ? doux(borne((e.q - (b.id === 'route' ? .6 : .42)) / (b.id === 'route' ? .35 : .5))) : pret ? 0 : 1));
  if (e.a.nom === 'maree' || e.b?.nom === 'maree') maree(e.T, t, (e.a.nom === 'maree' ? e.q : e.q - 1) * innerHeight);
  if (e.a.nom === 'etoiles' || e.b?.nom === 'etoiles') { ciel.p = e.a.nom === 'etoiles' ? e.a.p : 0; ciel.q = e.b?.nom === 'etoiles' ? 1 - e.q : 0; dessinerCiel() }
  if (e.a.nom === 'matieres' || e.b?.nom === 'matieres') ronds();
  if (e.a.nom === 'route' || e.b?.nom === 'route') carte(e);

  regard.x += ((regard.vivant ? regard.bx : Math.sin(t * .31) * .7) - regard.x) * .05; regard.y += ((regard.vivant ? regard.by : Math.sin(t * .23 + 1) * .5) - regard.y) * .05;
  let vue = { a: e.a, b: e.b, q: e.q, passage: null, braises: null };
  if (pret) {
    if (e.b) vue.passage = PASSAGES[e.a.nom](e.q);
    if (e.a.nom === 'arrivee' && e.b) vue.braises = { o: decor3D.foyerFeu(), force: rampe(e.q, .35, .9) };
    if (e.a.nom === 'feu') { const [x, y] = decor3D.foyerFeu(); vue.braises = { o: [x, y - .03 + e.q * 1.12], force: 1 - e.q ** 3, monte: e.q } }
  }
  if (saut) vue = saut.arrive ? { a: { nom: 'traversee', T: saut.T, p: 0, u: 0 }, b: vue.a, q: saut.k2, passage: { type: 'cercle', centre: [.5, .45], irr: .06, flou: .03, bord: [.9, .55, .25] } } : { a: vue.q > .5 ? vue.b : vue.a, b: { nom: 'traversee', T: saut.T, p: 0, u: 0 }, q: saut.k1, passage: { type: 'fondu' } };
  if (!pret && e.a.nom === 'cases') racine.style.setProperty('--aube', Temps.jour(Temps.heure(T)).toFixed(2));                                         // sans relief : l'aube en simple dégradé
  if (pret) decor3D.dessiner({ t, souris: [regard.x, regard.y], intro: nom.v, ...vue });
}
gsap.ticker.add(image);
ScrollTrigger.addEventListener('refresh', mesurer);

/* ------------------------------------------------------------------ avance rapide : d'un moment à l'autre, la journée défile */
const passage = $('#passage');
function sauter({ y, T1, titre, cible }) {
  if (saut) return;
  const fin = () => { if (cible) { const h = cible.querySelector('h1, h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) } } };
  const poser = () => { const v = typeof y === 'function' ? y() : y; lenis ? lenis.scrollTo(v, { immediate: true, force: true }) : scrollTo(0, v); ScrollTrigger.update() };
  if (calme) { poser(); fin(); return }
  const s = saut = { T, k1: 0, k2: 0, arrive: false }, D = mel(1.1, 1.7, borne(Math.abs(T1 - T) / 1200)), g = passage.querySelector('.passage-heure'), l = $('#passage-lieu'); affichee = '';
  l.textContent = titre || ''; racine.classList.add('en-passage'); lenis.stop(); if (essai.k) gsap.killTweensOf(essai), essai.k = 0;
  const haut = -(innerHeight / 2 - 34), petit = 27 / parseFloat(getComputedStyle(g).fontSize);
  const film = gsap.timeline({ onComplete() { saut = null; affichee = ''; gsap.set(passage, { visibility: 'hidden' }); passage.onclick = null; lenis.start(); fin() } });
  film.set(passage, { visibility: 'visible' }, 0).fromTo(g, { scale: petit, y: haut, opacity: 1 }, { scale: 1, y: 0, duration: .7, ease: 'power3.out' }, 0).fromTo(l, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45 }, .35)
    .to(s, { k1: 1, duration: .45, ease: 'power1.inOut' }, 0).to(s, { T: T1, duration: D, ease: 'power2.inOut' }, .2)
    .call(() => { poser(); s.arrive = true }, null, D + .1)
    .to(s, { k2: 1, duration: .8, ease: 'power1.inOut' }, D + .15).to(l, { opacity: 0, duration: .25 }, D + .15).to(g, { scale: petit, y: haut, duration: .65, ease: 'power3.inOut' }, D + .15)
    .call(() => racine.classList.remove('en-passage'), null, D + .55).to(g, { opacity: 0, duration: .15 }, D + .8);
  passage.onclick = () => film.timeScale(5);                                       // un clic pour aller plus vite
}
const TITRES = {}; $$('.programme a').forEach(a => TITRES[a.getAttribute('href').slice(1)] = a.lastChild.textContent); TITRES.arrivee = 'L’arrivée'; TITRES.reserver = 'Votre nuit ici';
let retour = null;
function aller(id, titre) {
  const b = bornes.find(x => x.id === id), d = Math.abs(b.y - scrollY); if (!b || d < 4) return;
  if (d < innerHeight * 1.6) { lenis ? lenis.scrollTo(b.y, { duration: 1.4 }) : b.e.scrollIntoView(); return }
  if (id === 'reserver') { retour = { y: scrollY, T }; const [h, m] = Temps.ecrire(Math.round(T / 5) * 5); $('#retour').textContent = `Reprendre la visite à ${h}\u00a0h\u00a0${m}`; $('#retour').hidden = false }
  sauter({ y: () => { mesurer(); return bornes.find(x => x.id === id).y }, T1: b.p[0][1], titre: titre || TITRES[id], cible: b.e });
}
$('#retour').onclick = () => { if (!retour) return; const r = retour; retour = null; $('#retour').hidden = true; sauter({ y: r.y, T1: r.T, titre: 'La visite reprend' }) };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); if (prog.contains(a)) programme(false); aller(a.getAttribute('href').slice(1)) });

/* le programme derrière l'horloge */
const prog = $('#programme'), ouvrir = $('#ouvrir'); prog.hidden = false;
function programme(o) { prog.classList.toggle('ouvert', o); ouvrir.setAttribute('aria-expanded', o); if (lenis) o ? lenis.stop() : lenis.start(); (o ? $('#fermer') : ouvrir).focus({ preventScroll: true }) }
ouvrir.onclick = () => programme(true); $('#fermer').onclick = () => programme(false); addEventListener('keydown', e => e.key === 'Escape' && prog.classList.contains('ouvert') && programme(false));


/* ------------------------------------------------------------------ 18 h 40 : le nom se couche derrière le baobab, comme le soleil */
large.addEventListener('change', () => { if (!pret) decorSimple(); else decor3D.charger(); ScrollTrigger.refresh() });
if (!decor3D) { decorSimple(); gsap.from('.nom', { yPercent: calme ? 0 : 70, opacity: 0, duration: 2, ease: 'power3.out', delay: .15 }) }
gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.arrivee', start: 'top top', end: 'bottom bottom', scrub: true } })
  .to('.scene', { scale: calme ? 1 : 1.32, duration: 1 }, 0)
  .to('.nom', { y: () => $('.scene').offsetHeight * (large.matches ? .5 : .46), scale: .76, duration: .62, ease: 'power1.in' }, 0).to('.nom', { color: '#ff9c52', duration: .4 }, .05).to('.nom', { opacity: 0, duration: .16 }, .46)
  .to('.arrivee-texte', { autoAlpha: 0, duration: .16 }, .06)
  .to('.nuit-fond', { opacity: .97, duration: .6 }, .2).to('.nuit-avant', { opacity: .68, duration: .6 }, .2)
  .to('.etoiles', { opacity: 1, duration: .4 }, .42).to('.lueurs', { opacity: 1, duration: .4 }, .3)
  .to('.arrivee-nuit', { opacity: 1, duration: .16 }, .68);

/* textes qui se relaient (feu, étoiles, pirogue) */
['#feu', '#etoiles', '#pirogue'].forEach(s => {
  const e = $$(s + ' .etape'), n = e.length, d = calme ? 0 : 26, t = gsap.timeline({ defaults: { ease: 'none', duration: .05 }, scrollTrigger: { trigger: s, start: 'top top', end: 'bottom bottom', scrub: true } });
  e.forEach((x, i) => { if (i) t.fromTo(x, { opacity: 0, y: d }, { opacity: 1, y: 0 }, i / n + .01); if (i < n - 1) t.to(x, { opacity: 0, y: -d }, (i + 1) / n - .05) }); t.to({}, { duration: .01 }, .99);
});

/* vidéos : elles ne tournent que lorsqu'elles sont à l'écran */
$$('.film').forEach(s => {
  const v = s.querySelector('video'); if (calme) return;
  // on télécharge un écran et demi avant d'y arriver, dans la taille utile à l'appareil
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); v.src = `video/${v.dataset.film}-${large.matches ? 'hd' : 'm'}.mp4`; v.preload = 'auto' }, { rootMargin: '150% 0px' }).observe(s);
  new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => {}) : v.pause(), { rootMargin: '20% 0px' }).observe(s);
  if (!decor3D) gsap.fromTo(v, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom bottom', scrub: true } });
});

/* ------------------------------------------------------------------ 22 h 45 : Orion et l'hexagone d'hiver, à leurs vraies positions (heures, degrés, taille) */
const A = { Bételgeuse: [5.92, 7.4, 3.1, '#ffc08a'], Rigel: [5.24, -8.2, 3.4, '#cfe0ff'], bel: [5.42, 6.3, 2.3], sai: [5.8, -9.7, 2.1], a: [5.68, -1.9, 2.2], b: [5.6, -1.2, 2.2], c: [5.53, -.3, 2.1],
  Aldébaran: [4.6, 16.5, 2.9, '#ffbd8c'], Capella: [5.28, 46, 3.2, '#ffe9bd'], Pollux: [7.76, 28, 2.8, '#ffd8a8'], Procyon: [7.66, 5.2, 2.9], Sirius: [6.75, -16.7, 4.2, '#e6efff'], castor: [7.58, 31.9, 2.3], p1: [3.79, 24.1, 1.2], p2: [3.82, 24.5, 1], p3: [3.75, 24.4, 1], p4: [3.77, 23.6, .9] };
const TRAITS = [['Bételgeuse', 'bel'], ['Bételgeuse', 'a'], ['bel', 'c'], ['c', 'b'], ['b', 'a'], ['a', 'sai'], ['c', 'Rigel'], ['sai', 'Rigel']], CERCLE = ['Rigel', 'Aldébaran', 'Capella', 'Pollux', 'Procyon', 'Sirius', 'Rigel'];
const rs = hasard(11), POUSSIERE = Array.from({ length: 2600 }, () => [rs() * 9 + 1.5, rs() * 130 - 50, .3 + rs() ** 5 * 1.3, .25 + rs() * .6]), cc = $('#carte-ciel'), gc = cc.getContext('2d'), ciel = { p: 0, q: 0, bet: [0, 0] };
// distances réelles, en années-lumière : quand on bouge, les étoiles proches glissent plus que les lointaines
const LOIN = { Bételgeuse: 550, Rigel: 860, bel: 250, sai: 650, a: 1260, b: 2000, c: 1200, Aldébaran: 65, Capella: 43, Pollux: 34, Procyon: 11.5, Sirius: 8.6, castor: 51, p1: 444, p2: 444, p3: 444, p4: 444 };
for (const n in A) A[n].g = calme ? 0 : 46 * (1 - Math.log10(LOIN[n]) / 3.4);
let cl = 0, ch = 0;
function tailleCiel() { const k = Math.min(devicePixelRatio, 2); cl = cc.clientWidth; ch = cc.clientHeight; cc.width = cl * k; cc.height = ch * k; gc.setTransform(k, 0, 0, k, 0, 0) }
function dessinerCiel() {
  const p = ciel.p, z = doux(borne((p - .42) / .3)), g = gc, L = large.matches; g.clearRect(0, 0, cl, ch);
  const s = mel(Math.min(cl / 19, ch * .5 / 21), Math.min(cl / 58, ch * (L ? .86 : .6) / 66), z), ra = mel(5.6, 6.12, z), de = mel(-1.2, 14.5, z), cx = L ? cl * .68 : cl * .5, cy = ch * (L ? .52 : .665);
  const P = e => { const g = e.g || 2 + e[2]; return [cx + (ra - e[0]) * 15 * s * .97 - regard.x * g, cy - (e[1] - de) * s - regard.y * g * .6] }, ligne = (a, b, q) => { const [x, y] = P(A[a]), [u, v] = P(A[b]); g.beginPath(); g.moveTo(x, y); g.lineTo(mel(x, u, q), mel(y, v, q)); g.stroke() };
  for (const e of POUSSIERE) { const [x, y] = P(e); if (x < 0 || x > cl || y < 0 || y > ch) continue; g.globalAlpha = e[3]; g.fillStyle = '#dfe6ff'; if (e[2] < .7) g.fillRect(x - e[2] * .9, y - e[2] * .9, e[2] * 1.8, e[2] * 1.8); else { g.beginPath(); g.arc(x, y, e[2], 0, 7); g.fill() } }
  g.lineWidth = 1.4; g.lineCap = 'round'; g.strokeStyle = '#ffc873'; const q = borne((p - .03) / .3) * TRAITS.length; TRAITS.forEach(([a, b], i) => { if (q > i) { g.globalAlpha = .75; ligne(a, b, borne(q - i)) } });
  const w = borne((p - .66) / .24) * 6; g.strokeStyle = '#e9eeff'; for (let i = 0; i < 6; i++) if (w > i) { g.globalAlpha = .6; ligne(CERCLE[i], CERCLE[i + 1], borne(w - i)) }
  const gros = mel(1.35, 1, z);
  for (const [n, e] of Object.entries(A)) {
    const [x, y] = P(e), r = e[2] * gros, h = g.createRadialGradient(x, y, 0, x, y, r * 5); g.globalAlpha = .5; h.addColorStop(0, e[3] || '#dfe8ff'); h.addColorStop(1, '#0c154000'); g.fillStyle = h; g.beginPath(); g.arc(x, y, r * 5, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    const o = n[0] === n[0].toLowerCase() ? 0 : n === 'Bételgeuse' || n === 'Rigel' ? borne((p - .16) / .1) : borne((p - .74) / .12);
    if (o) { g.globalAlpha = o * .9; g.fillStyle = '#f3f1f7'; g.font = '500 15px "Instrument Sans"'; const d = x > cl - 96 || n === 'Rigel' || n === 'Bételgeuse'; g.textAlign = d && n !== 'Rigel' ? 'right' : 'left'; g.fillText(n, x + (d && n !== 'Rigel' ? -14 : 14), y + (n === 'Rigel' ? 24 : 5)) }
  }
  g.globalAlpha = 1; ciel.bet = P(A.Bételgeuse);
  // la caméra se lève : les étoiles descendent du haut de l'écran
  cc.style.transform = ciel.q ? `translateY(${-ciel.q * 1.75 * ch}px)` : '';
}
tailleCiel();

/* ------------------------------------------------------------------ 23 h 45 : on passe la porte de la case ; la mer est derrière, jusqu'au lever du soleil */
gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.cases', start: 'top 35%', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
  .to('.cases-ombre', { opacity: 1, duration: .05 }, .2).fromTo('.liste', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .05 }, .21)
  .to(['.liste', '.cases-titre'], { autoAlpha: 0, duration: .04 }, .38).to('.cases-ombre', { opacity: 0, duration: .05 }, .39)
  .to(pas, { p: 1, duration: .22, ease: 'power1.in' }, .42).to('.chambre', { autoAlpha: 0, duration: .06 }, .56)
  .to('.mer-nuit', { opacity: 1, duration: .04 }, .6).to('.mer-nuit', { opacity: 0, duration: .04 }, .73)
  .to('.mer-aube', { opacity: 1, duration: .04 }, .88).to({}, { duration: .02 }, .98);

/* ------------------------------------------------------------------ 6 h 40 : la marée. Le curseur règle l'heure de tout l'écran : ciel, mer et bancs de sable */
const niveau = Temps.maree, curseur = $('#heure-maree'), flot = $('.flot'), coque = $('.coque'), reflet = $('.reflet'), sombre = $('.sombre');
$('#courbe').setAttribute('d', 'M' + Array.from({ length: 97 }, (_, i) => `${i / 96 * 1000} ${140 - 120 * niveau(Math.min(i * 15, 1439))}`).join('L'));
const ETATS = { haute: ['La mer est haute.', 'La pirogue passe partout, même dans les bolongs les plus étroits.'], descend: ['La mer descend.', 'Les bancs de sable apparaissent, les oiseaux s’y posent.'], basse: ['La mer est basse.', 'On marche jusqu’aux bancs de sable, avec les femmes qui ramassent les coquillages.'], monte: ['La mer monte.', 'C’est l’heure de se baigner, juste devant les cases.'] };
let phase = '', minuteLue = -1;
function maree(T, s, ancre) {                                                                                  // ancre : la pirogue reste sur l'eau pendant que les textes défilent
  const t = ((T % 1440) + 1440) % 1440, n = niveau(t), e = n > .78 ? 'haute' : n < .22 ? 'basse' : niveau(t + 5) > n ? 'monte' : 'descend', r = Math.round(t) % 1440, h = Temps.heure(T);
  if (r !== minuteLue) { minuteLue = r; $('#point').style.left = t / 14.4 + '%'; $('#point').style.top = (140 - 120 * n) / 160 * 92 + 'px'; const [a, b] = Temps.ecrire(r), l = `${a}\u00a0h\u00a0${b}`; $('#lue').textContent = l; curseur.setAttribute('aria-valuetext', l); if (essai.k < .5) curseur.value = r }
  if (e !== phase) { phase = e;[$('#etat').textContent, $('#conseil').textContent] = ETATS[e] }
  const flotte = doux(borne(n / .35)), v = calme ? 0 : flotte; s = calme ? 0 : s;                                // à marée basse, la pirogue se pose et penche
  flot.style.transform = `translateY(${ancre + (1 - n) * 26 + Math.sin(s * 1.1) * 5 * v}px)`; coque.style.transform = `rotate(${Math.sin(s * .8 + 1) * 1.1 * v - 5 * (1 - flotte)}deg)`;
  sombre.style.opacity = mel(mel(1, .36, Temps.jour(h)), 0, Temps.midi(h)).toFixed(3); reflet.style.opacity = .3 * flotte * mel(.3, 1, Temps.jour(h));
}
curseur.oninput = () => { if (!essai.k || essai.fin) essai.t = T; Object.assign(essai, { k: 1, fin: false, y: scrollY }); gsap.to(essai, { t: 1440 + +curseur.value, k: 1, duration: calme ? 0 : .5, ease: 'power2.out', overwrite: true }) };

/* ------------------------------------------------------------------ 10 h : les matières défilent de côté ; chaque rond est un hublot, l'image glisse derrière */
gsap.to('.rail', { x: () => -($('.rail').scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '.matieres', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
const hublots = $$('.rond img');
function ronds() { if (calme) return; for (const i of hublots) { const r = i.parentNode.getBoundingClientRect(), d = borne((r.left + r.width / 2 - innerWidth / 2) / innerWidth, -1.2, 1.2); i.style.transform = `translate(${(-d * 8.5 - regard.x * 1.2).toFixed(2)}%, ${(-regard.y * 1.2).toFixed(2)}%)` } }
$$('.menu details, .questions details').forEach(d => d.addEventListener('toggle', () => setTimeout(() => ScrollTrigger.refresh(), 500)));

/* 16 h 10 : la route se dessine */
const xy = ([o, a]) => [((o + 17.62) * 310).toFixed(1), ((14.86 - a) * 320 + 90).toFixed(1)], trace = p => 'M' + p.map(q => xy(q).join(' ')).join('L');
const COTE = [[-16.6, 16.8], [-17.0, 15.12], [-17.25, 14.89], [-17.42, 14.78], [-17.52, 14.75], [-17.5, 14.69], [-17.44, 14.65], [-17.42, 14.7], [-17.36, 14.75], [-17.27, 14.71], [-17.2, 14.66], [-17.14, 14.58], [-17.11, 14.54], [-17.06, 14.48], [-17.03, 14.44], [-16.97, 14.4], [-16.93, 14.34], [-16.92, 14.28], [-16.87, 14.22], [-16.84, 14.15], [-16.79, 14.07], [-16.77, 14.0], [-16.765, 13.9], [-16.75, 13.84], [-16.7, 13.8], [-16.66, 13.72], [-16.6, 13.66], [-16.56, 13.58], [-16.58, 13.48], [-16.68, 13.45], [-16.8, 13.4], [-16.78, 13.2], [-16.76, 12.6], [-16.7, 11]];
$('#terre').setAttribute('d', trace([[-16.2, 19.5], ...COTE, [-16.7, 7], [-2, 7], [-2, 19.5]]) + 'Z');
$('#bolongs').innerHTML = [[13, [[-16.78, 13.85], [-16.7, 13.92], [-16.6, 13.98], [-16.5, 14.1]]], [7, [[-16.5, 14.1], [-16.4, 14.13], [-16.28, 14.06], [-16.08, 14.12]]], [9, [[-16.72, 13.78], [-16.6, 13.86], [-16.5, 13.84]]], [6, [[-16.63, 13.68], [-16.55, 13.76], [-16.47, 13.78]]], [4, [[-16.6, 13.98], [-16.68, 14.03], [-16.71, 14.08]]], [4, [[-16.6, 13.86], [-16.62, 13.93], [-16.6, 13.98]]]].map(([l, p]) => `<path stroke-width="${l}" d="${trace(p)}"/>`).join('');
const ROUTE = [[-17.07, 14.67], [-17.0, 14.58], [-16.96, 14.48], [-16.93, 14.41], [-16.88, 14.31], [-16.83, 14.23], [-16.8, 14.17], [-16.71, 14.13], [-16.71, 14.08], [-16.745, 14.02]]; $('#piste').setAttribute('d', trace(ROUTE)); $('#trajet').setAttribute('d', trace(ROUTE));
$('#villes').innerHTML = [['Dakar', [-17.46, 14.72], 6, 26], ['Aéroport', ROUTE[0], 14, -8], ['Mbour', ROUTE[3], 14, 5], ['Joal', ROUTE[6], 14, -6], ['Tannaya', ROUTE.at(-1), 18, 14, 'fin']].map(([n, p, dx, dy, c]) => { const [x, y] = xy(p); return `<circle class="${c ? 'arrivee-ici' : ''}" cx="${x}" cy="${y}" r="4"/><text class="${c || ''}" x="${+x + dx}" y="${+y + dy}">${n}</text>` }).join('');
const tr = $('#trajet'), lg = tr.getTotalLength(); tr.style.strokeDasharray = lg;
function rouler(p) { const q = tr.getPointAtLength(lg * p); tr.style.strokeDashoffset = lg * (1 - p); $('#voiture').setAttribute('cx', q.x); $('#voiture').setAttribute('cy', q.y) }
rouler(0); ScrollTrigger.create({ trigger: '.route', start: 'top 30%', end: 'bottom bottom', onUpdate: s => rouler(borne(s.progress * 1.12)) });

/* la carte est posée à plat, comme sur une table, se redresse pendant la route, puis on plonge vers Tannaya */
const carteE = $('.carte'), bout = xy(ROUTE.at(-1)).map(Number);
function carte(e) {
  const p = e.a.nom === 'route' ? e.a.p : 0, z = e.a.nom === 'route' ? doux(e.q) : 0, w = carteE.clientWidth || carteE.getBoundingClientRect().width, h = carteE.clientHeight || innerHeight, s = Math.min(w / 400, h / 640);
  carteE.style.transformOrigin = `${(w - 400 * s) / 2 + bout[0] * s}px ${(h - 640 * s) / 2 + bout[1] * s}px`;
  carteE.style.transform = calme ? '' : `perspective(1300px) rotateX(${(34 * (1 - doux(p)) - regard.y * 2).toFixed(2)}deg) rotateY(${(regard.x * 2.5).toFixed(2)}deg) scale(${(1 + .10 * doux(p) + 2.4 * z * z).toFixed(3)})`;
}

/* ------------------------------------------------------------------ réservation : une nuit de plus, et la nuit passe vraiment sur le baobab */
const prix = { eau: 85000, baobab: 65000, famille: 120000 }, o = { n: 2, t: 170000 }, f = x => Math.round(x).toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0F';
function nuitee(sens) { if (calme) return; resa.but += 1440 * sens; gsap.to(resa, { d: resa.but, duration: 1.9, ease: 'power2.inOut', overwrite: true, onComplete() { resa.d = resa.but = 0 } }) }
function calculer() {
  choix = $('input[name=case]:checked').value; $('#nuits').textContent = o.n; $('#mot-nuits').textContent = o.n > 1 ? 'nuits' : 'nuit'; $('#moins').disabled = o.n < 2; $('#plus').disabled = o.n > 13; $('.reponse').textContent = '';
  if (resa.soir) { resa.soir = false; gsap.to(resa, { d: 0, duration: calme ? 0 : .8, overwrite: true }) }
  gsap.to(o, { t: prix[choix] * o.n, duration: calme ? 0 : .5, ease: 'power2.out', overwrite: true, onUpdate: () => $('#total').textContent = f(o.t), onComplete: () => $('#total').textContent = f(o.t) });
}
$('#moins').onclick = () => { o.n = Math.max(1, o.n - 1); calculer(); nuitee(-1) }; $('#plus').onclick = () => { o.n = Math.min(14, o.n + 1); calculer(); nuitee(1) };
$$('input[name=case]').forEach(i => i.onchange = calculer);
$$('[data-case]').forEach(b => b.onclick = () => { $(`input[value=${b.dataset.case}]`).checked = true; calculer(); aller('reserver', b.querySelector('b').textContent) });
$('.resa').onsubmit = e => { e.preventDefault(); $('.reponse').textContent = 'C’est une démonstration : aucune demande n’est envoyée.'; resa.but = 0; resa.soir = true; gsap.to(resa, { d: 85, duration: calme ? 0 : 2.4, ease: 'power1.inOut', overwrite: true }) };   // les lanternes s'allument

/* ------------------------------------------------------------------ départ */
ScrollTrigger.addEventListener('refreshInit', () => { tailleCiel(); if (pret) decor3D.taille() });
addEventListener('resize', () => { if (pret) decor3D.taille() });
addEventListener('load', () => ScrollTrigger.refresh()); document.fonts.ready.then(() => ScrollTrigger.refresh()); mesurer();
// connexion lente : le titre n'attend pas le relief
const patience = setTimeout(() => racine.classList.remove('attente'), 1200);
if (decor3D) decor3D.charger().then(ok => {
  clearTimeout(patience);
  if (!ok) { racine.classList.remove('attente'); racine.classList.add('sans-gl'); decorSimple(); affiches(); return }
  const dejaLa = !racine.classList.contains('attente'); pret = true; decor3D.taille(); if (dejaLa) nom.v = 1;
  image(gsap.ticker.time); racine.classList.add('avec-gl'); racine.classList.remove('attente'); setTimeout(() => pret && racine.classList.add('gl-seul'), 700);
  if (!dejaLa) gsap.to(nom, { v: 1, duration: calme ? 0 : 2, ease: 'power3.out', delay: .1 });
  decor3D.suite().then(preparer);
});
/* première visite : le navigateur prépare ses effets (carte du ciel, curseur, ronds) pendant un temps mort, pas au moment où l'on arrive dessus */
let bouge = 0; addEventListener('scroll', () => bouge = performance.now(), { passive: true });
function preparer() {
  if (calme || scrollY > bornes[1].f) return; if (performance.now() - bouge < 900 || saut) {      // jamais pendant que l'on défile
    setTimeout(preparer, 400); return
  }
  ciel.p = 1; ciel.q = 0; dessinerCiel(); if (window.createImageBitmap) createImageBitmap(cc, 0, 0, 1, 1).then(b => b.close(), () => 0);
  const d = document.createElement('div'); d.className = 'repetition'; d.inert = true; d.setAttribute('aria-hidden', 'true');
  for (const x of ['.maree-reglage', '.rail .rond', '.midi']) { const c = $(x).cloneNode(true); c.removeAttribute('style'); [c, ...c.querySelectorAll('[id]')].forEach(y => y.removeAttribute('id')); c.querySelectorAll('img').forEach(y => y.remove()); d.append(c) }
  document.body.append(d); setTimeout(() => d.remove(), 600);
}
})();
