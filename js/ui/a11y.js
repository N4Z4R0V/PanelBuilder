'use strict';
/* =====================================================================
   DOSTĘPNOŚĆ: kontrola panelu przed eksportem do HTML
   Sprawdza kontrast tekstu (WCAG 2.1: 4,5:1, a dla dużego tekstu 3:1), zbyt mały tekst, obrazy bez opisu alternatywnego,
   pola formularza bez nazwy dla czytników ekranu oraz puste przyciski i linki. Wyniki można kliknąć, aby zaznaczyć element.
   ===================================================================== */
const A11Y_FIELDS = new Set(['input', 'textarea', 'password', 'search', 'checkbox', 'radio', 'switch', 'date', 'time', 'fileinput', 'checklist', 'radiogroup', 'rating']);
const A11Y_PLACEHOLDER = new Set(['input', 'textarea', 'password', 'search']);   // te pola mają nazwę z podpowiedzi
// jasność względna koloru (WCAG); null, gdy koloru nie da się odczytać (gradient, przezroczystość)
function a11yLum(c) {
  if (!c || c === 'transparent' || /gradient|rgba\(.*,\s*0(\.0+)?\)/i.test(String(c))) return null;
  const h = toHex(c); if (!/^#[0-9a-f]{6}$/i.test(h)) return null;
  const ch = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  return .2126 * ch[0] + .7152 * ch[1] + .0722 * ch[2];
}
const a11yRatio = (a, b) => { const x = a11yLum(a), y = a11yLum(b); if (x == null || y == null) return null; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
function a11yAudit() {
  const out = [], list = elements.filter(e => !isHid(e) && inPanel(e));
  list.forEach(e => {
    const add = msg => out.push({ id:e.id, name:layerName(e), msg });
    if (e.type === 'image' && e.src && !e.ariaLabel) add('Obraz bez opisu alternatywnego (alt) – wpisz „Opis dla czytników ekranu”');
    if (A11Y_FIELDS.has(e.type) && !e.ariaLabel && !(A11Y_PLACEHOLDER.has(e.type) && e.placeholder) && !(e.type !== 'input' && e.label)) add('Pole bez nazwy dla czytników ekranu');
    if ((e.type === 'button' || e.type === 'link') && !String(e.label || '').trim() && !e.ariaLabel) add('Pusty przycisk lub link');
    if (HAS_TEXT.includes(e.type) && String(e.label || '').trim() && !A11Y_FIELDS.has(e.type)) {
      const fs = +e.fontSize || 14, big = fs >= 24 || (fs >= 18.66 && +e.fontWeight >= 700);
      const bg = e.bgColor && a11yLum(e.bgColor) != null ? e.bgColor : panel.bgColor, r = a11yRatio(e.textColor || '#000000', bg);
      if (r != null && r < (big ? 3 : 4.5)) add('Niski kontrast tekstu: ' + r.toFixed(1) + ':1 (wymagane ' + (big ? '3' : '4,5') + ':1)');
      if (fs < 11) add('Bardzo mały tekst (' + fs + ' px)');
    }
  });
  return out;
}
function a11yHtml() {
  const r = ui.a11y;
  return `<p class="text-[11px] leading-snug text-ink-400">Sprawdza kontrast tekstu, opisy obrazów, nazwy pól i puste przyciski w panelu – zanim wyeksportujesz HTML.</p>` +
    `<button class="btn" data-act="a11yrun">Sprawdź dostępność</button>` +
    (!r ? '' : r.length ? `<div class="flex flex-col gap-1" role="list">${r.map(x => `<button class="rounded-md border border-ink-700 bg-ink-800 px-2 py-1.5 text-left text-[11px] text-ink-200 hover:bg-ink-700" role="listitem" data-act="a11ysel:${esc(x.id)}"><b class="text-ink-50" data-no-i18n>${esc(x.name)}</b><br>${esc(x.msg)}</button>`).join('')}</div>`
      : '<p class="rounded-md border border-ink-700 bg-ink-800 px-2 py-1.5 text-[11px] text-emerald-400">Nie znaleziono problemów.</p>');
}
