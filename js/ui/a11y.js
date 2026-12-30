'use strict';
/* =====================================================================
   DOSTĘPNOŚĆ: kontrola panelu przed eksportem do HTML
   Sprawdza kontrast tekstu (WCAG 2.1: 4,5:1, a dla dużego tekstu 3:1), zbyt mały tekst, obrazy bez opisu alternatywnego,
   pola formularza bez nazwy dla czytników ekranu oraz puste przyciski i linki. Wyniki można kliknąć, aby zaznaczyć element.
   ===================================================================== */
const A11Y_FIELDS = new Set(['input', 'textarea', 'password', 'search', 'checkbox', 'radio', 'switch', 'date', 'time', 'fileinput', 'checklist', 'radiogroup', 'rating', 'signature']);
const A11Y_PLACEHOLDER = new Set(['input', 'textarea', 'password', 'search']);   // te pola mają nazwę z podpowiedzi
// jasność względna koloru (WCAG); null, gdy koloru nie da się odczytać (gradient, przezroczystość)
function a11yLum(c) {
  if (!c || c === 'transparent' || /gradient|rgba\(.*,\s*0(\.0+)?\)/i.test(String(c))) return null;
  const h = toHex(c); if (!/^#[0-9a-f]{6}$/i.test(h)) return null;
  const ch = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  return .2126 * ch[0] + .7152 * ch[1] + .0722 * ch[2];
}
const a11yRatio = (a, b) => { const x = a11yLum(a), y = a11yLum(b); if (x == null || y == null) return null; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// wszystkie barwy z cechy: jeden kolor albo punkty gradientu; [] gdy choć jednej nie da się odczytać (przezroczystość)
function a11yCols(v) {
  const g = isGradient(v) ? parseGradient(v) : null, l = g ? g.stops.map(s => s.c) : [v];
  return l.length && l.every(c => a11yLum(c) != null) ? l : [];
}
// tło, na którym naprawdę widać tekst: własne, potem najwyższy element leżący pod środkiem tekstu, na końcu panel; [] = nie wiadomo (np. zdjęcie)
function a11yBg(e) {
  const clear = v => !v || v === 'transparent', cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  if (!clear(e.bgColor)) return a11yCols(e.bgColor);
  for (let i = elements.indexOf(e) - 1; i >= 0; i--) {
    const b = elements[i]; if (isOut(b) || (b.tabOf && b.tabOf !== e.tabOf) || isLine(b) || cx < b.x || cx > b.x + b.w || cy < b.y || cy > b.y + b.h) continue;
    if (b.type === 'image' && b.src) return [];
    if (!clear(b.bgColor)) return a11yCols(b.bgColor);
  }
  return a11yCols(panel.bgColor);
}
// najgorszy kontrast w całym gradiencie – tekst ma być czytelny na każdym jego końcu
const a11yWorst = (fg, bg) => { const r = a11yCols(fg).flatMap(f => bg.map(b => a11yRatio(f, b))); return r.length ? Math.min(...r) : null; };
function a11yAudit() {
  const out = [], list = elements.filter(e => !isOut(e) && inPanel(e));
  list.forEach(e => {
    const add = (msg, fix) => out.push({ id:e.id, name:layerName(e), msg, fix });   // fix: 'contrast' | 'size' | 'rows' – to, co da się naprawić automatycznie
    if (e.type === 'image' && e.src && !e.ariaLabel) add('Obraz bez opisu alternatywnego (alt) – wpisz „Opis dla czytników ekranu”', 'desc');
    if (e.type === 'media' && e.src && !e.label && !e.ariaLabel) add('Wideo lub dźwięk bez tytułu – wpisz „Tytuł” albo opis dla czytników ekranu', 'desc');
    if (e.type === 'gallery' && !e.ariaLabel && galList(e).some(p => !p.cap)) add('Zdjęcia w galerii bez podpisów – wpisz je albo opis dla czytników ekranu', 'desc');
    if (A11Y_FIELDS.has(e.type) && !e.ariaLabel && !(A11Y_PLACEHOLDER.has(e.type) && e.placeholder) && !(e.type !== 'input' && e.label)) add('Pole bez nazwy dla czytników ekranu', 'desc');
    if (tblLow(e)) add('Tabela jest za niska – dolne wiersze są ucięte', 'rows');
    if ((e.type === 'button' || e.type === 'link') && !String(e.label || '').trim() && !e.ariaLabel) add('Pusty przycisk lub link', 'desc');
    if (HAS_TEXT.includes(e.type) && String(e.label || '').trim() && !A11Y_FIELDS.has(e.type)) {
      const fs = +e.fontSize || 14, big = fs >= 24 || (fs >= 18.66 && +e.fontWeight >= 700);
      const r = a11yWorst(e.textColor || '#000000', a11yBg(e));
      if (r != null && r < (big ? 3 : 4.5)) add('Niski kontrast tekstu: ' + r.toFixed(1) + ':1 (wymagane ' + (big ? '3' : '4,5') + ':1)', 'contrast');
      if (fs < 11) add('Bardzo mały tekst (' + fs + ' px)', 'size');
    }
  });
  return out;
}
// naprawa kontrastu: najbliższy czytelny kolor – czarny lub biały, zależnie od tła (zachowuje wygląd, gdy tekst jest już jasny lub ciemny)
function a11yFixEl(e, fix) {
  if (fix === 'size') { e.fontSize = 12; return true; }
  if (fix === 'rows') { tblOp(e, 'fith'); return true; }
  if (fix !== 'contrast') return false;
  const bg = a11yBg(e), dark = a11yWorst('#111827', bg), light = a11yWorst('#ffffff', bg);
  if (dark == null || light == null) return false;
  e.textColor = dark >= light ? '#111827' : '#ffffff';
  return true;
}
// podgląd naprawy bez zmieniania elementu: co się stanie po kliknięciu „Napraw” (kolor i nowy kontrast albo rozmiar)
function a11yPreview(x) {
  const e = byId(x.id); if (!e || !x.fix || x.fix === 'desc') return '';
  if (x.fix === 'size') return 'Po naprawie: tekst 12 px';
  if (x.fix === 'rows') return 'Po naprawie: wyższa tabela';
  const bg = a11yBg(e), dark = a11yWorst('#111827', bg), light = a11yWorst('#ffffff', bg);
  if (dark == null || light == null) return '';
  return dark >= light ? 'Po naprawie: ciemny tekst, kontrast ' + dark.toFixed(1) + ':1' : 'Po naprawie: jasny tekst, kontrast ' + light.toFixed(1) + ':1';
}
// naprawia jedną uwagę (id elementu + rodzaj) albo wszystkie naprawialne; zwraca liczbę poprawionych
function a11yFix(which) {
  const list = (ui.a11y || []).filter(x => x.fix && (which === 'all' || which === x.id + '|' + x.fix));
  let n = 0;
  list.forEach(x => { const e = byId(x.id); if (e && !isLock(e) && a11yFixEl(e, x.fix)) n++; });
  if (!n) return toast('Nie ma czego naprawić automatycznie');
  commit(); ui.a11y = a11yAudit(); refresh(); toast('Naprawiono uwag: ' + n);
}
// podpowiedź opisu z tego, co element już o sobie wie (identyfikator, notatka, adres, akcja, nazwa pliku) – użytkownik zatwierdza ją Enterem albo poprawia
function a11ySuggest(e) {
  const clean = s => String(s || '').replace(/[_-]+/g, ' ').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/\s+/g, ' ').trim();
  if (e.aiId && clean(e.aiId)) return clean(e.aiId).replace(/^\w/, c => c.toUpperCase());
  if (e.aiNote && String(e.aiNote).trim().length <= 60) return String(e.aiNote).trim();
  if (e.type === 'image') return clean(e.name || e.fileName);
  if (e.type === 'link' && e.url) { try { return new URL(e.url, 'https://x.invalid').hostname.replace(/^www\./, '').replace('x.invalid', ''); } catch { return ''; } }
  if (e.type === 'button') return { post:'Wyślij', json:'Wyślij', mailto:'Wyślij e-mail', csv:'Zapisz do pliku', reset:'Wyczyść', link:'Otwórz' }[e.action] || '';
  if (A11Y_FIELDS.has(e.type)) return clean(e.name || e.placeholder);
  return '';
}
function a11yHtml() {
  const r = ui.a11y, fixable = r ? r.filter(x => x.fix && x.fix !== 'desc').length : 0;
  return `<p class="text-[11px] leading-snug text-ink-400">Sprawdza kontrast tekstu, opisy obrazów, nazwy pól, puste przyciski i za niskie tabele w panelu – zanim wyeksportujesz HTML.</p>` +
    `<button class="btn" data-act="a11yrun">Sprawdź dostępność</button>` +
    (fixable ? `<button class="btn" data-act="a11yfix:all" title="Poprawia kontrast (czarny lub biały tekst) i zbyt mały tekst, powiększa za niskie tabele; opisów nie da się wymyślić automatycznie">Napraw automatycznie (${fixable})</button>` : '') +
    (!r ? '' : r.length ? `<div class="flex flex-col gap-1" role="list">${r.map(x => `<div class="flex flex-col gap-1" role="listitem"><div class="flex items-stretch gap-1"><button class="min-w-0 flex-1 rounded-md border border-ink-700 bg-ink-800 px-2 py-1.5 text-left text-[11px] text-ink-200 hover:bg-ink-700" data-act="a11ysel:${esc(x.id)}"><b class="text-ink-50" data-no-i18n>${esc(x.name)}</b><br>${esc(x.msg)}${a11yPreview(x) ? `<br><span class="text-emerald-400">${esc(a11yPreview(x))}</span>` : ""}</button>${x.fix && x.fix !== 'desc' ? `<button class="rounded-md border border-ink-700 bg-ink-800 px-2 text-[11px] text-emerald-400 hover:bg-ink-700" data-act="a11yfix:${esc(x.id + '|' + x.fix)}" title="Napraw tę uwagę">Napraw</button>` : ''}</div>${x.fix === 'desc' ? `<input class="field" type="text" data-a11y-desc="${esc(x.id)}" value="${esc(a11ySuggest(byId(x.id) || {}))}" placeholder="Wpisz opis i naciśnij Enter" aria-label="Opis dla czytników ekranu">` : ''}</div>`).join('')}</div>`
      : '<p class="rounded-md border border-ink-700 bg-ink-800 px-2 py-1.5 text-[11px] text-emerald-400">Nie znaleziono problemów.</p>');
}
// opis wpisany wprost na liście uwag: Enter zapisuje go jako „Opis dla czytników ekranu” (aria-label) elementu i odświeża kontrolę
inspector.addEventListener('keydown', ev => {
  const f = ev.target.closest && ev.target.closest('[data-a11y-desc]');
  if (!f || ev.key !== 'Enter') return;
  ev.preventDefault();
  const e = byId(f.dataset.a11yDesc), v = f.value.trim();
  if (!e || !v) return toast('Wpisz opis');
  e.ariaLabel = v; commit(); ui.a11y = a11yAudit(); refresh(); toast('Zapisano opis');
});
