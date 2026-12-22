'use strict';
/* PanelBuilder – sekcja „Efekty” w inspektorze (cienie, cień wewnętrzny, rozmycia, tryb mieszania, poświata, korekcja kolorów, zanikanie krawędzi, przechylenie 3D).
   Pola liczbowe mają suwak + pole: suwak zmienia wartość płynnie, a płótno odświeża się raz na klatkę (applyField → fastRefresh). */
/* Granice pól efektów (jak w typowych programach graficznych): suwak obejmuje zakres używany na co dzień, pole liczbowe pozwala wpisać więcej.
   [min suwaka, max suwaka, min pola, max pola] */
const FX_LIM = {
  off:   [-100, 100, -400, 400],     // przesunięcie cienia (px)
  blur:  [0, 100, 0, 250],           // rozmycie cienia (px) – jak „Rozmiar” w Photoshopie
  spread:[-50, 100, -200, 200],      // rozmiar cienia (spread, px)
  pct:   [0, 100, 0, 100],           // krycie (%)
  lblur: [0, 50, 0, 100],            // rozmycie warstwy / tła (px)
  ang:   [-180, 180, -180, 180],     // kąt gradientu (°)
  col:   [0, 200, 0, 300],           // korekcja kolorów (%): jasność, kontrast, nasycenie
  tilt:  [-60, 60, -80, 80],         // przechylenie 3D (°)
  persp: [200, 2000, 100, 3000],     // perspektywa (px)
  fade:  [5, 100, 5, 100],           // długość zaniku krawędzi (%)
  cpos:  [0, 100, -50, 150],         // środek gradientu radialnego (% szerokości / wysokości)
  rad:   [10, 200, 5, 300],          // promień gradientu radialnego (% przekątnej)
  rep:   [2, 12, 2, 20],             // liczba powtórzeń gradientu
};
const fxSl = (label, prop, v, lim, step = 1) => { const [a, b, fa, fb] = FX_LIM[lim]; return F.slider(label, prop, v, fa, fb, step, b, undefined, '', a); };
const fxFields = (els, e) => {
  const html = !isSvgFx(els);
  const shadow = n => {
    const on = e['sh' + n], p = 'sh' + n;
    return F.check(n === 1 ? 'Cień rzucany' : 'Cień rzucany 2', p, on) + (on ?
      F.color('Kolor cienia', p + 'C', e[p + 'C'] || '#000000') +
      fxSl('Przesunięcie X', p + 'X', e[p + 'X'] ?? 2, 'off') + fxSl('Przesunięcie Y', p + 'Y', e[p + 'Y'] ?? (n === 1 ? 4 : 8), 'off') +
      fxSl('Rozmycie', p + 'B', e[p + 'B'] ?? (n === 1 ? 8 : 24), 'blur') + (html ? fxSl('Rozmiar (spread)', p + 'S', e[p + 'S'] ?? 0, 'spread') : '') +
      fxSl('Krycie (%)', p + 'A', e[p + 'A'] ?? (n === 1 ? 35 : 20), 'pct') : '');
  };
  return F.select('Tryb mieszania', 'blend', e.blend || 'normal', FX_BLEND) +
    F.check('Cień prosty (gotowy)', 'boxShadow', e.boxShadow) +
    shadow(1) + shadow(2) +
    F.check('Cień wewnętrzny / poświata wewnętrzna', 'ish', e.ish) + (e.ish ?
      F.color('Kolor', 'ishC', e.ishC || '#000000') +
      fxSl('Przesunięcie X', 'ishX', e.ishX ?? 0, 'off') + fxSl('Przesunięcie Y', 'ishY', e.ishY ?? 2, 'off') +
      fxSl('Rozmycie', 'ishB', e.ishB ?? 8, 'blur') + fxSl('Krycie (%)', 'ishA', e.ishA ?? 45, 'pct') +
      '<p class="text-[11px] leading-snug text-ink-500">Przesunięcie 0 / 0 daje poświatę wewnętrzną na całym obwodzie.</p>' : '') +
    fxSl('Rozmycie warstwy (px)', 'fxBlur', e.fxBlur ?? 0, 'lblur') + fxSl('Rozmycie tła (px)', 'bgBlur', e.bgBlur ?? 0, 'lblur') +
    F.check('Poświata zewnętrzna (glow)', 'glow', e.glow) + (e.glow ?
      F.color('Kolor poświaty', 'glowC', e.glowC || '#3b82f6') + fxSl('Rozmiar (px)', 'glowB', e.glowB ?? 14, 'blur') + fxSl('Siła (%)', 'glowA', e.glowA ?? 80, 'pct') : '') +
    F.check('Korekcja kolorów', 'fxCol', e.fxCol) + (e.fxCol ?
      fxSl('Jasność (%)', 'fxBri', e.fxBri ?? 100, 'col') + fxSl('Kontrast (%)', 'fxCon', e.fxCon ?? 100, 'col') + fxSl('Nasycenie (%)', 'fxSat', e.fxSat ?? 100, 'col') +
      fxSl('Odcień (°)', 'fxHue', e.fxHue ?? 0, 'ang') + fxSl('Skala szarości (%)', 'fxGray', e.fxGray ?? 0, 'pct') + fxSl('Sepia (%)', 'fxSep', e.fxSep ?? 0, 'pct') + fxSl('Negatyw (%)', 'fxInv', e.fxInv ?? 0, 'pct') : '') +
    F.check('Zanikanie krawędzi', 'fade', e.fade) + (e.fade ?
      fxSl('Kierunek zaniku (°)', 'fadeAng', e.fadeAng ?? 180, 'ang') + fxSl('Długość zaniku (%)', 'fadeLen', e.fadeLen ?? 40, 'fade') : '') +
    fxSl('Przechylenie 3D w osi X (°)', 'tiltX', e.tiltX ?? 0, 'tilt') + fxSl('Przechylenie 3D w osi Y (°)', 'tiltY', e.tiltY ?? 0, 'tilt') +
    fxSl('Perspektywa 3D (px)', 'tiltP', e.tiltP ?? 800, 'persp', 10);
};
// gradient obrysu (linie, strzałki, pióra, kształty) ustawia się w oknie koloru obrysu, w zakładce Gradient (colorpicker.js)
const SG_FOR = ['arrow', 'line', 'pen', 'shape'];
// komplet ustawień gradientu obrysu z wartościami domyślnymi – bez pierwszego koloru gradient zaczyna się od koloru obrysu
const sgOf = e => ({ sgType:SG_TYPES.some(t => t[0] === e.sgType) ? e.sgType : 'linear', sgN:Math.round(Math.min(5, Math.max(2, +e.sgN || 2))),
  sgC1:e.sgC1 || e.stroke || SG_DEF[0], sgC2:e.sgC2 || SG_DEF[1], sgC3:e.sgC3 || SG_DEF[2], sgC4:e.sgC4 || SG_DEF[3], sgC5:e.sgC5 || SG_DEF[4],
  sgRev:!!e.sgRev, sgAngle:e.sgAngle ?? 0, sgCx:e.sgCx ?? 50, sgCy:e.sgCy ?? 50, sgR:e.sgR ?? 100, sgRep:e.sgRep ?? 3 });
// ten sam gradient jako tło CSS (podgląd i próbka koloru); kąt 0 w SVG to kierunek w prawo, czyli 90° w CSS
const sgCss = e => {
  const g = sgOf(e), c = sgColors({ ...e, ...g }, SG_DEF[0]), a = (+g.sgAngle || 0) + 90;
  if (g.sgType === 'radial') return `radial-gradient(circle at ${+g.sgCx || 0}% ${+g.sgCy || 0}%, ${c.join(', ')} ${+g.sgR || 100}%)`;
  if (g.sgType === 'mirror') return `linear-gradient(${a}deg, ${c.concat(c.slice(0, -1).reverse()).join(', ')})`;
  if (g.sgType === 'repeat') { const w = 100 / (+g.sgRep || 3); return `repeating-linear-gradient(${a}deg, ${c.map((x, i) => `${x} ${(i * w / (c.length - 1)).toFixed(1)}%`).join(', ')})`; }
  return `linear-gradient(${a}deg, ${c.join(', ')})`;
};
// pole koloru obrysu: przy włączonym gradiencie próbka pokazuje gradient, a wpisanie koloru wraca do jednolitego obrysu
const strokeColor = (label, e) => F.color(label, 'stroke', e.stroke, { grad:e.sgOn ? sgCss(e) : '' });
const isSvgFx = els => els.every(x => (PB.widgets[x.type] && PB.widgets[x.type].caps && PB.widgets[x.type].caps.ann) || x.stroke !== undefined);
