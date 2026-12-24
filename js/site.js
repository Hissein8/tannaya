(() => {
gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, large = matchMedia('(min-aspect-ratio: 1/1)');
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mel = (a, b, p) => a + (b - a) * p, doux = p => p * p * (3 - 2 * p);
const visible = (s, f) => new IntersectionObserver(([e]) => f(e.isIntersecting), { rootMargin: '15% 0px' }).observe($(s));

/* défilement doux + ancres */
const lenis = window.lenis = calme ? null : new Lenis({ lerp: .11, anchors: true });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0) }
const aller = c => lenis ? lenis.scrollTo(c, { duration: 1.6 }) : $(c).scrollIntoView();

/* étoiles et lanternes de l'arrivée */
function hasard(a) { return () => (a = a * 16807 % 2147483647) / 2147483647 }
function decor() {
  const c = $('.etoiles'), l = c.offsetWidth, h = c.offsetHeight, k = Math.min(devicePixelRatio, 2), g = c.getContext('2d'), r = hasard(7), bas = .5; c.width = l * k; c.height = h * k; g.scale(k, k);
  for (let i = 0; i < 520; i++) { const y = r() ** 1.25 * bas, f = 1 - y / bas; g.globalAlpha = (.25 + r() * .75) * Math.min(1, f * 2.2); g.fillStyle = r() > .8 ? '#ffe2b8' : '#e9eeff'; g.beginPath(); g.arc(r() * l, y * h, .35 + r() ** 6 * 1.5, 0, 7); g.fill() }
  const p = large.matches ? [[10.4, 64], [15.8, 64], [80.9, 64], [93.1, 63.6], [38.6, 79.5], [55.5, 79.5], [26.6, 67.4], [32.1, 68.2], [37.9, 69], [44, 70]] : [[24.9, 66.3], [74.7, 66.5], [38.8, 74.8], [59.8, 75.2]];
  $('.lueurs').innerHTML = p.map(([x, y]) => `<i style="left:${x}%;top:${y}%"></i>`).join('');
}

/* l'heure avance avec la page : [avancement dans l'écran, heure] ; fond : couleur de la barre quand le texte passe dessous */
const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m }, J = 1440;
const reperes = [
  ['#arrivee', [[0, '18:40'], [1, '20:10']]], ['#feu', [[0, '21:00'], [1, '22:25']]], ['#etoiles', [[0, '22:45'], [1, '23:30']]],
  ['#cases', [[0, '23:45'], [.4, '24:30'], [.6, '27:00'], [1, '30:25']]], ['#maree', [[0, '30:40'], [1, '30:40']]], ['#pirogue', [[0, '31:00'], [1, '32:30']]],
  ['#matieres', [[0, '34:00'], [1, '35:30']]], ['#table', [[0, '36:30'], [1, '37:30']]], ['#route', [[0, '40:10'], [1, '42:30']]], ['#reserver', [[0, '42:40'], [1, '42:40']]],
].map(([s, p]) => ({ e: $(s), p: p.map(([a, h]) => [a, min(h)]) }));
const JOUR = { maree: '', matieres: '#e7ecf6', table: '#ffc34d', route: '', reserver: '#bfc6e2' };
let bornes = [];
function mesurer() { bornes = reperes.map(r => { const y = r.e.getBoundingClientRect().top + scrollY; return { ...r, y, f: y + Math.max(1, r.e.offsetHeight - innerHeight) } }) }
function lire(p, x) { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return mel(a[1], b[1], borne((x - a[0]) / (b[0] - a[0]))) }
function montre() {
  const y = scrollY; let t = bornes[0].p[0][1], ici = bornes[0];
  bornes.forEach((b, i) => { if (y >= b.y) t = lire(b.p, (y - b.y) / (b.f - b.y)); if (y >= b.y - 40) ici = b; const s = bornes[i + 1]; if (s && y > b.f) t = mel(b.p.at(-1)[1], s.p[0][1], borne((y - b.f) / (s.y - b.f))) });
  t = Math.round(t / 5) * 5 % J; $('#heure').textContent = Math.floor(t / 60); $('#minute').textContent = String(t % 60).padStart(2, '0');
  const f = JOUR[ici.e.id], b = $('.barre'); b.classList.toggle('jour', f !== undefined); b.classList.toggle('plein', !!f); if (f) b.style.setProperty('--fond', f); b.classList.toggle('descendu', y > innerHeight * .9);
}
ScrollTrigger.addEventListener('refresh', () => { mesurer(); montre() }); addEventListener('scroll', montre, { passive: true });

/* le programme derrière l'horloge */
const prog = $('#programme'), ouvrir = $('#ouvrir'); prog.hidden = false;
function programme(o) { prog.classList.toggle('ouvert', o); ouvrir.setAttribute('aria-expanded', o); if (lenis) o ? lenis.stop() : lenis.start(); (o ? $('#fermer') : ouvrir).focus({ preventScroll: true }) }
ouvrir.onclick = () => programme(true); $('#fermer').onclick = () => programme(false); addEventListener('keydown', e => e.key === 'Escape' && prog.classList.contains('ouvert') && programme(false));
$$('.programme a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); programme(false); const c = $(a.getAttribute('href')); lenis ? lenis.scrollTo(c, { immediate: true, force: true }) : c.scrollIntoView() }));

/* 18 h 40 : le nom se couche derrière le baobab, comme le soleil */
decor(); large.addEventListener('change', () => { decor(); ScrollTrigger.refresh() });
gsap.from('.nom', { yPercent: calme ? 0 : 70, opacity: 0, duration: 2, ease: 'power3.out', delay: .15 });
gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.arrivee', start: 'top top', end: 'bottom bottom', scrub: true } })
  .to('.scene', { scale: calme ? 1 : 1.32, duration: 1 }, 0)
  .to('.nom', { y: () => $('.scene').offsetHeight * (large.matches ? .5 : .46), scale: .76, duration: .62, ease: 'power1.in' }, 0).to('.nom', { color: '#ff9c52', duration: .4 }, .05).to('.nom', { opacity: 0, duration: .16 }, .46)
  .to('.arrivee-texte', { autoAlpha: 0, duration: .16 }, .06)
  .to('.nuit-fond', { opacity: .97, duration: .6 }, .2).to('.nuit-avant', { opacity: .68, duration: .6 }, .2)
  .to('.etoiles', { opacity: 1, duration: .4 }, .42).to('.lueurs', { opacity: 1, duration: .4 }, .3)
  .to('.arrivee-nuit', { opacity: 1, duration: .16 }, .68);

/* textes qui se relaient (feu, étoiles, pirogue) */
['#feu', '#etoiles', '#pirogue'].forEach(s => {
  const e = $$(s + ' .etape'), n = e.length, t = gsap.timeline({ defaults: { ease: 'none', duration: .05 }, scrollTrigger: { trigger: s, start: 'top top', end: 'bottom bottom', scrub: true } });
  e.forEach((x, i) => { if (i) t.fromTo(x, { opacity: 0 }, { opacity: 1 }, i / n + .01); if (i < n - 1) t.to(x, { opacity: 0 }, (i + 1) / n - .05) }); t.to({}, { duration: .01 }, .99);
});

/* vidéos : elles ne tournent que lorsqu'elles sont à l'écran */
$$('.film').forEach(s => {
  const v = s.querySelector('video'); if (calme) return;
  new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => {}) : v.pause(), { rootMargin: '20% 0px' }).observe(s);
  gsap.fromTo(v, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom bottom', scrub: true } });
});

/* 22 h 45 : Orion et l'hexagone d'hiver, à leurs vraies positions (heures, degrés, taille) */
const A = { Bételgeuse: [5.92, 7.4, 3.1, '#ffc08a'], Rigel: [5.24, -8.2, 3.4, '#cfe0ff'], bel: [5.42, 6.3, 2.3], sai: [5.8, -9.7, 2.1], a: [5.68, -1.9, 2.2], b: [5.6, -1.2, 2.2], c: [5.53, -.3, 2.1],
  Aldébaran: [4.6, 16.5, 2.9, '#ffbd8c'], Capella: [5.28, 46, 3.2, '#ffe9bd'], Pollux: [7.76, 28, 2.8, '#ffd8a8'], Procyon: [7.66, 5.2, 2.9], Sirius: [6.75, -16.7, 4.2, '#e6efff'], castor: [7.58, 31.9, 2.3], p1: [3.79, 24.1, 1.2], p2: [3.82, 24.5, 1], p3: [3.75, 24.4, 1], p4: [3.77, 23.6, .9] };
const TRAITS = [['Bételgeuse', 'bel'], ['Bételgeuse', 'a'], ['bel', 'c'], ['c', 'b'], ['b', 'a'], ['a', 'sai'], ['c', 'Rigel'], ['sai', 'Rigel']], CERCLE = ['Rigel', 'Aldébaran', 'Capella', 'Pollux', 'Procyon', 'Sirius', 'Rigel'];
const rs = hasard(11), POUSSIERE = Array.from({ length: 2600 }, () => [rs() * 9 + 1.5, rs() * 130 - 50, .3 + rs() ** 5 * 1.3, .25 + rs() * .6]), cc = $('#carte-ciel'), gc = cc.getContext('2d'), ciel = { p: 0 };
let cl = 0, ch = 0;
function tailleCiel() { const k = Math.min(devicePixelRatio, 2); cl = cc.clientWidth; ch = cc.clientHeight; cc.width = cl * k; cc.height = ch * k; gc.setTransform(k, 0, 0, k, 0, 0) }
function dessinerCiel() {
  const p = ciel.p, z = doux(borne((p - .42) / .3)), g = gc, L = large.matches; g.clearRect(0, 0, cl, ch);
  const s = mel(Math.min(cl / 19, ch * .5 / 21), Math.min(cl / 58, ch * (L ? .86 : .6) / 66), z), ra = mel(5.6, 6.12, z), de = mel(-1.2, 14.5, z), cx = L ? cl * .68 : cl * .5, cy = ch * (L ? .52 : .665);
  const P = ([r, d]) => [cx + (ra - r) * 15 * s * .97, cy - (d - de) * s], ligne = (a, b, q) => { const [x, y] = P(A[a]), [u, v] = P(A[b]); g.beginPath(); g.moveTo(x, y); g.lineTo(mel(x, u, q), mel(y, v, q)); g.stroke() };
  for (const e of POUSSIERE) { const [x, y] = P(e); if (x < 0 || x > cl || y < 0 || y > ch) continue; g.globalAlpha = e[3]; g.fillStyle = '#dfe6ff'; g.beginPath(); g.arc(x, y, e[2], 0, 7); g.fill() }
  g.lineWidth = 1.4; g.lineCap = 'round'; g.strokeStyle = '#ffc873'; const q = borne((p - .03) / .3) * TRAITS.length; TRAITS.forEach(([a, b], i) => { if (q > i) { g.globalAlpha = .75; ligne(a, b, borne(q - i)) } });
  const w = borne((p - .66) / .24) * 6; g.strokeStyle = '#e9eeff'; for (let i = 0; i < 6; i++) if (w > i) { g.globalAlpha = .6; ligne(CERCLE[i], CERCLE[i + 1], borne(w - i)) }
  const gros = mel(1.35, 1, z);
  for (const [n, e] of Object.entries(A)) {
    const [x, y] = P(e), r = e[2] * gros, h = g.createRadialGradient(x, y, 0, x, y, r * 5); g.globalAlpha = .5; h.addColorStop(0, e[3] || '#dfe8ff'); h.addColorStop(1, '#0c154000'); g.fillStyle = h; g.beginPath(); g.arc(x, y, r * 5, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    const o = n[0] === n[0].toLowerCase() ? 0 : n === 'Bételgeuse' || n === 'Rigel' ? borne((p - .16) / .1) : borne((p - .74) / .12);
    if (o) { g.globalAlpha = o * .9; g.fillStyle = '#f3f1f7'; g.font = '500 15px "Instrument Sans"'; const d = x > cl - 96 || n === 'Rigel' || n === 'Bételgeuse'; g.textAlign = d && n !== 'Rigel' ? 'right' : 'left'; g.fillText(n, x + (d && n !== 'Rigel' ? -14 : 14), y + (n === 'Rigel' ? 24 : 5)) }
  }
  g.globalAlpha = 1;
}
tailleCiel(); ScrollTrigger.create({ trigger: '#etoiles', start: 'top bottom', end: 'bottom top', onUpdate: () => { const r = $('#etoiles').getBoundingClientRect(); ciel.p = borne(-r.top / (r.height - innerHeight)); dessinerCiel() } }); dessinerCiel();

/* 23 h 45 : la case s'ouvre dans un cercle ; on passe la porte ; la mer est derrière, jusqu'au lever du soleil */
const mer = Mer($('#mer')), ch_ = $('.chambre'), PORTE = { x: .179, y: .535, l: .172, h: .155 }; let boite = {}, pas = { p: 0 };
function chambre() {
  const L = innerWidth, H = $('.cases .plan').offsetHeight, w = Math.max(L, H * .56667), h = w / .56667, x = -(w - L) * .15, y = borne(H * .5 - .51 * h, H - h, 0);
  Object.assign(ch_.style, { width: w + 'px', height: h + 'px', left: x + 'px', top: y + 'px', transformOrigin: `${PORTE.x * 100}% ${PORTE.y * 100}%` });
  boite = { w, h, dx: L / 2 - (x + PORTE.x * w), dy: H / 2 - (y + PORTE.y * h), z: 1.25 * Math.max(L / (PORTE.l * w), H / (PORTE.h * h)) }; if (mer) { mer.taille(); mer.horizon = 1 - (y + .512 * h) / H }
  avancer();
}
// la porte ne glisse vers le centre qu'autant que le zoom le permet : l'image couvre toujours l'écran
function avancer() {
  const s = boite.z ** pas.p, m = (d, marge) => { const a = Math.abs(d), b = marge * (s - 1); return a && b ? Math.sign(d) * (a ** -4 + b ** -4) ** -.25 : 0 };
  gsap.set(ch_, { scale: s, x: m(boite.dx, (boite.dx > 0 ? PORTE.x : 1 - PORTE.x) * boite.w), y: m(boite.dy, (boite.dy > 0 ? PORTE.y : 1 - PORTE.y) * boite.h) });
}
chambre(); ScrollTrigger.addEventListener('refreshInit', () => { chambre(); tailleCiel() });
gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.cases', start: 'top 35%', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
  .fromTo('.hublot', { '--r': '0%' }, { '--r': '90%', duration: .16, ease: 'power2.in' }, 0)
  .fromTo('.chambre img', { scale: calme ? 1 : 1.12 }, { scale: 1, duration: .2, ease: 'power1.out' }, 0)
  .to('.cases-ombre', { opacity: 1, duration: .05 }, .2).fromTo('.liste', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .05 }, .21)
  .to(['.liste', '.cases-titre'], { autoAlpha: 0, duration: .04 }, .38).to('.cases-ombre', { opacity: 0, duration: .05 }, .39)
  .to(pas, { p: 1, duration: .22, ease: 'power1.in', onUpdate: avancer }, .42).to('.chambre', { autoAlpha: 0, duration: .005 }, .64)
  .to('.mer-nuit', { opacity: 1, duration: .04 }, .6).to('.mer-nuit', { opacity: 0, duration: .04 }, .73)
  .to(mer || {}, { jour: 1, duration: .36 }, .62).to('.mer-aube', { opacity: 1, duration: .04 }, .88).to({}, { duration: .02 }, .98);
if (mer) { visible('.cases', v => mer.actif = v); gsap.ticker.add(t => mer.dessiner(calme ? 5 : t)) }

/* 6 h 40 : la marée, haute à 7 h, puis toutes les 12 h 25 */
const niveau = t => .5 + .5 * Math.cos((t - 420) / 745 * 2 * Math.PI), m = { t: 60 }, curseur = $('#heure-maree');
$('#courbe').setAttribute('d', 'M' + Array.from({ length: 97 }, (_, i) => `${i / 96 * 1000} ${140 - 120 * niveau(i * 15)}`).join('L'));
const ETATS = { haute: ['La mer est haute.', 'La pirogue passe partout, même dans les bolongs les plus étroits.'], descend: ['La mer descend.', 'Les bancs de sable apparaissent, les oiseaux s’y posent.'], basse: ['La mer est basse.', 'On marche jusqu’aux bancs de sable, avec les femmes qui ramassent les coquillages.'], monte: ['La mer monte.', 'C’est l’heure de se baigner, juste devant les cases.'] };
let etat = '';
function maree() {
  const t = m.t, n = niveau(t), e = n > .78 ? 'haute' : n < .22 ? 'basse' : niveau(t + 5) > n ? 'monte' : 'descend', h = Math.floor(t / 60) % 24;
  $('.maree').style.setProperty('--eau', 76 - 25 * n + '%'); $('#point').style.left = t / 14.4 + '%'; $('#point').style.top = (140 - 120 * n) / 160 * 92 + 'px'; $('#lue').textContent = `${h}\u00a0h\u00a0${String(Math.round(t % 60)).padStart(2, '0')}`;
  if (e !== etat) { etat = e;[$('#etat').textContent, $('#conseil').textContent] = ETATS[e] }
}
curseur.oninput = () => gsap.to(m, { t: +curseur.value, duration: calme ? 0 : .35, ease: 'power2.out', overwrite: true, onUpdate: maree, onComplete: maree });
maree(); ScrollTrigger.create({ trigger: '.maree', start: 'top 40%', once: true, onEnter: () => gsap.to(m, { t: 420, duration: calme ? 0 : 2.6, ease: 'power2.inOut', onUpdate: maree, onComplete: maree }) });
let houle = false; visible('.maree', v => houle = v);
function vagues(t) { let d = 'M0 60'; for (let x = 0; x <= 1200; x += 30) d += `L${x} ${30 + 9 * Math.sin(x / 95 + t * 1.1) + 6 * Math.sin(x / 41 - t * 1.6)}`; $('#houle').setAttribute('d', d + 'L1200 60Z'); const y = x => 9 * Math.sin(x / 95 + t * 1.1) + 6 * Math.sin(x / 41 - t * 1.6); $('.coque').style.transform = `translateY(${(y(520) + y(600) + y(680)) / 3 * .57 - 4}px) rotate(${(y(740) - y(460)) * .09}deg)` }
vagues(0); if (!calme) gsap.ticker.add(t => houle && vagues(t));

/* 10 h : les matières défilent de côté */
gsap.to('.rail', { x: () => -($('.rail').scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '.matieres', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });

/* 12 h 30 : le soleil passe */
if (!calme) gsap.fromTo('.soleil', { yPercent: 62 }, { yPercent: -34, ease: 'none', scrollTrigger: { trigger: '.table', start: 'top bottom', end: 'bottom top', scrub: true } });
$$('.menu details, .questions details').forEach(d => d.addEventListener('toggle', () => setTimeout(() => ScrollTrigger.refresh(), 500)));

/* 16 h 10 : la route se dessine */
const xy = ([o, a]) => [((o + 17.62) * 310).toFixed(1), ((14.86 - a) * 320 + 90).toFixed(1)], trace = p => 'M' + p.map(q => xy(q).join(' ')).join('L');
const COTE = [[-16.6, 16.8], [-17.0, 15.12], [-17.25, 14.89], [-17.42, 14.78], [-17.52, 14.75], [-17.5, 14.69], [-17.44, 14.65], [-17.42, 14.7], [-17.36, 14.75], [-17.27, 14.71], [-17.2, 14.66], [-17.14, 14.58], [-17.11, 14.54], [-17.06, 14.48], [-17.03, 14.44], [-16.97, 14.4], [-16.93, 14.34], [-16.92, 14.28], [-16.87, 14.22], [-16.84, 14.15], [-16.79, 14.07], [-16.77, 14.0], [-16.765, 13.9], [-16.75, 13.84], [-16.7, 13.8], [-16.66, 13.72], [-16.6, 13.66], [-16.56, 13.58], [-16.58, 13.48], [-16.68, 13.45], [-16.8, 13.4], [-16.78, 13.2], [-16.76, 12.6], [-16.7, 11]];
$('#terre').setAttribute('d', trace([...COTE, [-8, 11], [-8, 16.8]]) + 'Z');
$('#bolongs').innerHTML = [[13, [[-16.78, 13.85], [-16.7, 13.92], [-16.6, 13.98], [-16.5, 14.1]]], [7, [[-16.5, 14.1], [-16.4, 14.13], [-16.28, 14.06], [-16.08, 14.12]]], [9, [[-16.72, 13.78], [-16.6, 13.86], [-16.5, 13.84]]], [6, [[-16.63, 13.68], [-16.55, 13.76], [-16.47, 13.78]]], [4, [[-16.6, 13.98], [-16.68, 14.03], [-16.71, 14.08]]], [4, [[-16.6, 13.86], [-16.62, 13.93], [-16.6, 13.98]]]].map(([l, p]) => `<path stroke-width="${l}" d="${trace(p)}"/>`).join('');
const ROUTE = [[-17.07, 14.67], [-17.0, 14.58], [-16.96, 14.48], [-16.93, 14.41], [-16.88, 14.31], [-16.83, 14.23], [-16.8, 14.17], [-16.71, 14.13], [-16.71, 14.08], [-16.745, 14.02]]; $('#piste').setAttribute('d', trace(ROUTE)); $('#trajet').setAttribute('d', trace(ROUTE));
$('#villes').innerHTML = [['Dakar', [-17.46, 14.72], 6, 26], ['Aéroport', ROUTE[0], 14, -8], ['Mbour', ROUTE[3], 14, 5], ['Joal', ROUTE[6], 14, -6], ['Tannaya', ROUTE.at(-1), 18, 14, 'fin']].map(([n, p, dx, dy, c]) => { const [x, y] = xy(p); return `<circle cx="${x}" cy="${y}" r="4"/><text class="${c || ''}" x="${+x + dx}" y="${+y + dy}">${n}</text>` }).join('');
const tr = $('#trajet'), lg = tr.getTotalLength(); tr.style.strokeDasharray = lg;
function rouler(p) { const q = tr.getPointAtLength(lg * p); tr.style.strokeDashoffset = lg * (1 - p); $('#voiture').setAttribute('cx', q.x); $('#voiture').setAttribute('cy', q.y) }
rouler(0); ScrollTrigger.create({ trigger: '.route', start: 'top 30%', end: 'bottom bottom', onUpdate: s => rouler(borne(s.progress * 1.12)) });

/* réservation */
const prix = { eau: 85000, baobab: 65000, famille: 120000 }, o = { n: 2, t: 170000 }, f = x => Math.round(x).toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0F';
function calculer() {
  $('#nuits').textContent = o.n; $('#mot-nuits').textContent = o.n > 1 ? 'nuits' : 'nuit'; $('#moins').disabled = o.n < 2; $('#plus').disabled = o.n > 13; $('.reponse').textContent = '';
  gsap.to(o, { t: prix[$('input[name=case]:checked').value] * o.n, duration: calme ? 0 : .5, ease: 'power2.out', overwrite: true, onUpdate: () => $('#total').textContent = f(o.t), onComplete: () => $('#total').textContent = f(o.t) });
}
$('#moins').onclick = () => { o.n = Math.max(1, o.n - 1); calculer() }; $('#plus').onclick = () => { o.n = Math.min(14, o.n + 1); calculer() };
$$('input[name=case]').forEach(i => i.onchange = calculer);
$$('[data-case]').forEach(b => b.onclick = () => { $(`input[value=${b.dataset.case}]`).checked = true; calculer(); aller('#reserver') });
$('.resa').onsubmit = e => { e.preventDefault(); $('.reponse').textContent = 'C’est une démonstration : aucune demande n’est envoyée.' };
addEventListener('load', () => ScrollTrigger.refresh()); document.fonts.ready.then(() => { ScrollTrigger.refresh(); dessinerCiel() }); mesurer(); montre();
})();
