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
      fxSl('Przesunięcie X', p + 'X', e[p + 'X'] ?? (n === 1 ? 2 : 0), 'off') + fxSl('Przesunięcie Y', p + 'Y', e[p + 'Y'] ?? (n === 1 ? 4 : 8), 'off') +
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
// gradient obrysu (rysunki poza zamazaniem) ustawia się w oknie koloru obrysu, w zakładce Gradient (colorpicker.js); kod gradientów: core/gradient.js
const SG_FOR = ['arrow', 'line', 'pen', 'shape', 'callout', 'step', 'dim', 'dimang', 'dimrad'];
// czy główny kolor rysunku (pasek nad elementem, szybkie kolory) to obrys, który może być gradientem – w dymku i kroku jest nim wypełnienie
const sgMain = e => SG_FOR.includes(e.type) && e.type !== 'callout' && e.type !== 'step' && (e.type !== 'shape' || +e.strokeWidth > 0);
// pole koloru obrysu: przy włączonym gradiencie próbka pokazuje gradient, a wpisanie koloru wraca do jednolitego obrysu
const strokeColor = (label, e) => F.color(label, 'stroke', e.stroke, { grad:e.sgOn ? gradStr(gradOf(e)) : '' });
const isSvgFx = els => els.every(x => (PB.widgets[x.type] && PB.widgets[x.type].caps && PB.widgets[x.type].caps.ann) || x.stroke !== undefined);
