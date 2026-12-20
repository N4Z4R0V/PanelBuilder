'use strict';
/* =====================================================================
   STYLE ELEMENTÓW I PĘDZEL FORMATOWANIA
   Styl = zestaw cech wyglądu (kolory, obrys, cień, efekty, gradient, czcionka) bez rozmiaru, położenia i treści.
   Pędzel: „Kopiuj wygląd” zapamiętuje styl zaznaczonego elementu, „Wklej wygląd” nakłada go na zaznaczenie.
   Zapisane style trafiają do localStorage (panelbuilder_styles) i działają w każdym projekcie.
   ===================================================================== */
const STYLE_KEY = 'panelbuilder_styles';
// cechy wyglądu: zwykłe (nadpisywane tylko, gdy styl je ma) i efekty (nakładane w całości – brak w stylu = wyłączone)
const STYLE_BASE = /^(bgColor|stroke|strokeWidth|dash|radius|borderColor|borderWidth|borderStyle|textColor|color|fontFamily|fontWeight|fontStyle|textAlign|lineHeight|letterSpacing)$/;
const STYLE_FX = /^(opacity|blend|bgBlur|boxShadow|sh[12][A-Z]\w*|ish[A-Z]?\w*|fx[A-Z]\w*|glow\w*|fade\w*|tilt[A-Z]|sg[A-Z]\w*)$/;
const styleOf = el => { const o = {}; Object.keys(el).forEach(k => { if (STYLE_BASE.test(k) || STYLE_FX.test(k)) o[k] = JSON.parse(JSON.stringify(el[k])); }); return o; };
function styleApply(list, st) {
  list.forEach(el => {
    Object.keys(el).forEach(k => { if (STYLE_FX.test(k)) delete el[k]; });   // efekty: styl decyduje o całości
    Object.keys(st).forEach(k => { el[k] = JSON.parse(JSON.stringify(st[k])); });
  });
}
const styleLoad = () => { try { const a = JSON.parse(localStorage.getItem(STYLE_KEY) || '[]'); return Array.isArray(a) ? a.filter(s => s && s.name && s.st) : []; } catch { return []; } };
const styleStore = a => { try { localStorage.setItem(STYLE_KEY, JSON.stringify(a)); } catch { toast('Nie udało się zapisać stylu (brak miejsca w pamięci przeglądarki)'); } };
const styleSwatch = st => { const c = [st.bgColor, st.stroke, st.textColor, st.color].find(v => v && v !== 'transparent'); return c ? safeColor(c, '#888888') : '#888888'; };
// sekcja inspektora „Style”: pole nazwy + zapisane style (klik = zastosuj) + pędzel formatowania
function stylesHtml(els) {
  const list = styleLoad(), one = els.length === 1;
  return `<div class="flex gap-2"><button class="btn flex-1" data-act="stlcopy" title="Zapamiętuje wygląd zaznaczonego elementu (kolory, obrys, efekty, czcionka)" ${one ? '' : 'disabled'}>Kopiuj wygląd</button>` +
      `<button class="btn flex-1" data-act="stlpaste" ${ui.painter ? '' : 'disabled'} title="Nakłada zapamiętany wygląd na zaznaczone elementy">Wklej wygląd</button></div>` +
    `<div class="flex gap-2"><input id="style-name" type="text" maxlength="40" class="field min-w-0 flex-1" placeholder="Nazwa nowego stylu" aria-label="Nazwa nowego stylu" ${one ? '' : 'disabled'}><button class="btn" data-act="stlsave" ${one ? '' : 'disabled'} title="Zapisuje wygląd zaznaczonego elementu jako nazwany styl">Zapisz styl</button></div>` +
    (list.length ? `<div class="flex flex-col gap-1">${list.map((s, i) => `<div class="flex items-center gap-1">${ui.styleEdit === i ? `<input type="text" maxlength="40" class="field min-w-0 flex-1" data-stlname="${i}" value="${esc(s.name)}" aria-label="Nowa nazwa stylu">` : `<button class="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-ink-700 bg-ink-800 px-2 py-1.5 text-left text-xs text-ink-200 hover:bg-ink-700" data-act="stluse:${i}" title="Zastosuj ten styl do zaznaczenia"><span class="h-3.5 w-3.5 shrink-0 rounded-sm border border-ink-500" style="background:${styleSwatch(s.st)}"></span><span class="min-w-0 flex-1 truncate" data-no-i18n>${esc(s.name)}</span></button>`}<button class="btn btn-sq" data-act="stlren:${i}" aria-label="Zmień nazwę stylu" title="Zmień nazwę stylu">${ic('pencil')}</button><button class="btn btn-sq" data-act="stldel:${i}" aria-label="Usuń styl" title="Usuń styl">${ic('trash')}</button></div>`).join('')}</div>`
      : '<p class="text-[11px] leading-snug text-ink-500">Nie masz jeszcze zapisanych stylów. Ustaw wygląd elementu, wpisz nazwę i kliknij „Zapisz styl”.</p>');
}
// zmiana nazwy: Enter lub utrata fokusu zatwierdza, Esc anuluje; nazwa nie może się powtórzyć ani być pusta
function styleRename(i, name) {
  const a = styleLoad(); name = String(name || '').trim(); ui.styleEdit = null;
  if (!a[i]) return renderInspector();
  if (!name) toast('Nazwa stylu nie może być pusta');
  else if (a.some((s, j) => j !== i && s.name === name)) toast('Styl o tej nazwie już istnieje');
  else if (a[i].name !== name) { a[i].name = name; styleStore(a); toast('Zmieniono nazwę stylu na „' + name + '”'); }
  renderInspector();
}
inspector.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'style-name') { e.preventDefault(); const b = inspector.querySelector('[data-act="stlsave"]'); if (b) b.click(); return; }
  const t = e.target.closest && e.target.closest('[data-stlname]'); if (!t) return;
  if (e.key === 'Enter') { e.preventDefault(); t.dataset.done = '1'; styleRename(+t.dataset.stlname, t.value); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t.dataset.done = '1'; ui.styleEdit = null; renderInspector(); }
});
inspector.addEventListener('focusout', e => {
  const t = e.target.closest && e.target.closest('[data-stlname]'); if (!t || t.dataset.done) return;
  t.dataset.done = '1'; styleRename(+t.dataset.stlname, t.value);
});
