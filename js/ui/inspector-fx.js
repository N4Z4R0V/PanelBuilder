'use strict';
/* PanelBuilder – sekcja „Efekty” w inspektorze (cienie, cień wewnętrzny, rozmycia, tryb mieszania, gradient obrysu).
   Pola liczbowe mają suwak + pole: suwak zmienia wartość płynnie, a płótno odświeża się raz na klatkę (applyField → fastRefresh). */
const fxSl = (label, prop, v, min, max, step = 1) => F.slider(label, prop, v, min, max, step);
const fxFields = (els, e) => {
  const html = !isSvgFx(els);
  const shadow = n => {
    const on = e['sh' + n], p = 'sh' + n;
    return F.check(n === 1 ? 'Cień rzucany' : 'Cień rzucany 2', p, on) + (on ?
      F.color('Kolor cienia', p + 'C', e[p + 'C'] || '#000000') +
      fxSl('Przesunięcie X', p + 'X', e[p + 'X'] ?? 2, -100, 100) + fxSl('Przesunięcie Y', p + 'Y', e[p + 'Y'] ?? (n === 1 ? 4 : 8), -100, 100) +
      fxSl('Rozmycie', p + 'B', e[p + 'B'] ?? (n === 1 ? 8 : 24), 0, 100) + (html ? fxSl('Rozmiar (spread)', p + 'S', e[p + 'S'] ?? 0, -50, 100) : '') +
      fxSl('Krycie (%)', p + 'A', e[p + 'A'] ?? (n === 1 ? 35 : 20), 0, 100) : '');
  };
  const strokeG = els.every(x => ['arrow', 'line', 'pen', 'shape'].includes(x.type));
  return F.select('Tryb mieszania', 'blend', e.blend || 'normal', FX_BLEND) +
    shadow(1) + shadow(2) +
    F.check('Cień wewnętrzny / poświata wewnętrzna', 'ish', e.ish) + (e.ish ?
      F.color('Kolor', 'ishC', e.ishC || '#000000') +
      fxSl('Przesunięcie X', 'ishX', e.ishX ?? 0, -50, 50) + fxSl('Przesunięcie Y', 'ishY', e.ishY ?? 2, -50, 50) +
      fxSl('Rozmycie', 'ishB', e.ishB ?? 8, 0, 60) + fxSl('Krycie (%)', 'ishA', e.ishA ?? 45, 0, 100) +
      '<p class="text-[11px] leading-snug text-ink-500">Przesunięcie 0 / 0 daje poświatę wewnętrzną na całym obwodzie.</p>' : '') +
    fxSl('Rozmycie warstwy (px)', 'fxBlur', e.fxBlur ?? 0, 0, 50) + fxSl('Rozmycie tła (px)', 'bgBlur', e.bgBlur ?? 0, 0, 40) +
    (strokeG ? F.check('Gradient obrysu', 'sgOn', e.sgOn) + (e.sgOn ?
      F.select('Rodzaj gradientu', 'sgType', e.sgType || 'linear', [['linear', 'Gradient liniowy'], ['radial', 'Gradient radialny']]) +
      F.color('Kolor początkowy', 'sgC1', e.sgC1 || e.stroke || '#ef4444') + F.color('Kolor końcowy', 'sgC2', e.sgC2 || '#3b82f6') +
      ((e.sgType || 'linear') === 'linear' ? fxSl('Kąt gradientu (°)', 'sgAngle', e.sgAngle ?? 0, -180, 180) : '') : '') : '');
};
const isSvgFx = els => els.every(x => (PB.widgets[x.type] && PB.widgets[x.type].caps && PB.widgets[x.type].caps.ann) || x.stroke !== undefined);
