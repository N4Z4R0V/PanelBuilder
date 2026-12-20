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
// gradient obrysu: rodzaj, 2–5 kolorów, gotowe zestawy, odwrócenie oraz parametry zależne od rodzaju (kąt / środek i promień / liczba powtórzeń)
const sgFields = e => {
  const type = SG_TYPES.some(t => t[0] === e.sgType) ? e.sgType : 'linear', n = Math.round(Math.min(5, Math.max(2, +e.sgN || 2)));
  const cur = [e.sgC1 || e.stroke || SG_DEF[0], e.sgC2 || SG_DEF[1], e.sgC3 || SG_DEF[2], e.sgC4 || SG_DEF[3], e.sgC5 || SG_DEF[4]];
  const presets = SG_PRESETS.map(([name, c], i) => `<button type="button" class="sg-pre" data-act="sgpre:${i}" title="${esc(name)}" aria-label="${esc(name)}" style="width:28px;height:20px;border-radius:5px;border:1px solid #475569;cursor:pointer;background:linear-gradient(90deg,${c.join(',')})"></button>`).join('');
  let h = F.select('Rodzaj gradientu', 'sgType', type, SG_TYPES) +
    `<div class="fld"><span class="lbl">Gotowe zestawy kolorów</span><div class="flex flex-wrap gap-1.5 pt-1">${presets}</div></div>` +
    F.select('Liczba kolorów', 'sgN', n, [[2, '2'], [3, '3'], [4, '4'], [5, '5']]);
  for (let i = 0; i < n; i++) h += F.color(n === 2 ? (i ? 'Kolor końcowy' : 'Kolor początkowy') : 'Kolor ' + (i + 1), 'sgC' + (i + 1), cur[i]);
  h += F.check('Odwróć kolejność kolorów', 'sgRev', e.sgRev);
  if (type === 'radial') h += fxSl('Środek X (%)', 'sgCx', e.sgCx ?? 50, 'cpos') + fxSl('Środek Y (%)', 'sgCy', e.sgCy ?? 50, 'cpos') + fxSl('Promień (%)', 'sgR', e.sgR ?? 100, 'rad');
  else h += fxSl('Kąt gradientu (°)', 'sgAngle', e.sgAngle ?? 0, 'ang') + (type === 'repeat' ? fxSl('Liczba powtórzeń', 'sgRep', e.sgRep ?? 3, 'rep') : '');
  return h;
};
// gradient obrysu mieszka w zakładce Właściwości (sekcja Wygląd) – tylko dla linii, strzałek, piór i kształtów
const strokeGradHtml = (els, e) => els.every(x => ['arrow', 'line', 'pen', 'shape'].includes(x.type)) ? F.check('Gradient obrysu', 'sgOn', e.sgOn) + (e.sgOn ? sgFields(e) : '') : '';
const isSvgFx = els => els.every(x => (PB.widgets[x.type] && PB.widgets[x.type].caps && PB.widgets[x.type].caps.ann) || x.stroke !== undefined);
