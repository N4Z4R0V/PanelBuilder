'use strict';
/* PanelBuilder – sekcja „Efekty” w inspektorze (cienie, cień wewnętrzny, rozmycia, tryb mieszania, gradient obrysu).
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
  const strokeG = els.every(x => ['arrow', 'line', 'pen', 'shape'].includes(x.type));
  return F.select('Tryb mieszania', 'blend', e.blend || 'normal', FX_BLEND) +
    shadow(1) + shadow(2) +
    F.check('Cień wewnętrzny / poświata wewnętrzna', 'ish', e.ish) + (e.ish ?
      F.color('Kolor', 'ishC', e.ishC || '#000000') +
      fxSl('Przesunięcie X', 'ishX', e.ishX ?? 0, 'off') + fxSl('Przesunięcie Y', 'ishY', e.ishY ?? 2, 'off') +
      fxSl('Rozmycie', 'ishB', e.ishB ?? 8, 'blur') + fxSl('Krycie (%)', 'ishA', e.ishA ?? 45, 'pct') +
      '<p class="text-[11px] leading-snug text-ink-500">Przesunięcie 0 / 0 daje poświatę wewnętrzną na całym obwodzie.</p>' : '') +
    fxSl('Rozmycie warstwy (px)', 'fxBlur', e.fxBlur ?? 0, 'lblur') + fxSl('Rozmycie tła (px)', 'bgBlur', e.bgBlur ?? 0, 'lblur') +
    (strokeG ? F.check('Gradient obrysu', 'sgOn', e.sgOn) + (e.sgOn ?
      F.select('Rodzaj gradientu', 'sgType', e.sgType || 'linear', [['linear', 'Gradient liniowy'], ['radial', 'Gradient radialny']]) +
      F.color('Kolor początkowy', 'sgC1', e.sgC1 || e.stroke || '#ef4444') + F.color('Kolor końcowy', 'sgC2', e.sgC2 || '#3b82f6') +
      ((e.sgType || 'linear') === 'linear' ? fxSl('Kąt gradientu (°)', 'sgAngle', e.sgAngle ?? 0, 'ang') : '') : '') : '');
};
const isSvgFx = els => els.every(x => (PB.widgets[x.type] && PB.widgets[x.type].caps && PB.widgets[x.type].caps.ann) || x.stroke !== undefined);
