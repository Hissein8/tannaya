/* Le temps du site. Une seule horloge (en minutes, sans retour à zéro à minuit) règle la lumière et les images. */
window.Temps = (() => {
  const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const doux = p => p * p * (3 - 2 * p);
  const mel = (a, b, p) => a + (b - a) * p;
  const rampe = (x, a, b) => doux(borne((x - a) / (b - a)));
  const heure = T => ((T / 60) % 24 + 24) % 24;

  /* 0 = nuit noire, 1 = soleil sur l'horizon ou au-dessus */
  const jour = h => h < 12 ? borne((h - 4.6) / 1.9) : 1 - borne((h - 18.9) / 1.5);
  /* 0 = lumière rasante, 1 = plein jour */
  const midi = h => h < 12 ? rampe(h, 6.6, 9) : 1 - rampe(h, 16.4, 18.5);
  /* hauteur du soleil au-dessus de l'horizon, en hauteurs d'écran */
  const soleil = h => h < 12
    ? -.045 + .135 * rampe(jour(h), .5, 1) + Math.max(0, h - 6.5) * .17
    : h < 18.67 ? .055 + (18.67 - h) * .17 : .055 - (h - 18.67) * .2;
  const lune = h => .235 - .26 * rampe(jour(h), 0, .55);
  /* la nuit sur la photo du baobab, prise à 18 h 40 */
  const nuit = h => h < 12 ? 1 - rampe(h, 5.2, 7) : rampe(h, 18.8, 20);
  /* marée haute à 7 h, puis toutes les 12 h 25 */
  const maree = T => .5 + .5 * Math.cos(((T % 1440) - 420) / 745 * 2 * Math.PI);

  const ecrire = T => { const t = ((Math.round(T) % 1440) + 1440) % 1440; return [Math.floor(t / 60), String(t % 60).padStart(2, '0')] };
  return { borne, doux, mel, rampe, heure, jour, midi, soleil, lune, nuit, maree, ecrire };
})();
