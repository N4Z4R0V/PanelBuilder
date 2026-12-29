'use strict';
/* =====================================================================
   DOKUMENTY SERYJNE: jeden projekt i arkusz (Excel lub CSV) dają po jednym dokumencie z każdego wiersza
   Pole to nazwa kolumny w klamrach, np. {Imię}, wpisana w zwykły tekst, więc projekt nie potrzebuje żadnych dodatkowych danych.
   Arkusz zostaje tylko w pamięci do zamknięcia programu: bywają w nim dane osobowe, które nie powinny trafić do pliku projektu.
   ===================================================================== */
const SER_MAX = 500, SER_RE = /\{([^{}]{1,80})\}/g;
let serData = null, serOpt = { out:'', paper:'A4', per:'real', gap:4, frame:true, row:1 };   // serData = { name, head, rows }
const serKey = s => String(s).normalize('NFC').replace(/[\s\u00a0]+/g, ' ').trim().toLowerCase();
const serEsc = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
const serMap = (d, row) => { const m = new Map(); d.head.forEach((h, c) => { const k = serKey(h); if (k && !m.has(k)) m.set(k, row ? String(row[c] ?? '') : h); }); return m; };
/* przechodzi po tekstach, które mogą zawierać pola; formuły są pomijane, bo klamry oznaczają w nich inne elementy */
function serWalk(t, fn) {
  if (t.panel.title) t.panel.title = fn(String(t.panel.title));
  t.elements.forEach(el => {
    [...FND_FIELDS, ['kpiValue'], ['data'], ...(el.type === 'qrcode' ? FND_QR[el.qrKind || 'text'] || [] : [])].forEach(([k]) => {
      if (typeof el[k] !== 'string' || !el[k].includes('{') || (k === 'label' && (el.type === 'image' || (el.type === 'icon' && el.iconName)))) return;
      el[k] = fn(el[k], k === 'label' && el.type === 'text' && !!el.rich);
    });
    if (el.type === 'table' && Array.isArray(el.rows)) el.rows.forEach(r => Array.isArray(r) && r.forEach((c, i) => { if (typeof c === 'string' && c.includes('{') && !c.trim().startsWith('=')) r[i] = fn(c); }));
  });
  return t;
}
/* pola użyte na panelu: hit = kolumny z arkusza, miss = nazwy, których w arkuszu nie ma */
function serFields(t, d) {
  const map = serMap(d), hit = new Set(), miss = new Set();
  serWalk(structuredClone(t), (s, rich) => { (rich ? fndRich(s, /$^/g, '').text : s).replace(SER_RE, (m, k) => { if (map.has(serKey(k))) hit.add(serKey(k)); else miss.add(m); }); return s; });
  return { hit, miss };
}
function serFill(t, d, row) {
  const map = serMap(d, row), get = (m, k) => map.has(serKey(k)) ? map.get(serKey(k)) : m;
  return serWalk(structuredClone(t), (s, rich) => {
    if (!rich) return s.replace(SER_RE, get);
    new Set([...fndRich(s, /$^/g, '').text.matchAll(SER_RE)].map(m => m[0])).forEach(m => { const v = get(m, m.slice(1, -1)); if (v !== m) s = fndRich(s, new RegExp(serEsc(m), 'g'), v).out; });   // pole bywa rozcięte znacznikami, np. pogrubieniem
    return s;
  });
}
const serNow = () => ({ panel, elements });
const serBase = () => String(panel.title || '').replace(SER_RE, ' ').replace(/\s+/g, ' ').trim() || PB.i18n.t('Dokumenty');
const serFile = s => s.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'panel';
/* Dokumenty ze wszystkich wierszy. each = każdy w osobnym pliku: nazwę daje nazwa panelu z polem albo pierwsza kolumna.
   We wspólnym pliku nazwa jest ogólna, żeby dane z pierwszego wiersza nie trafiły do właściwości PDF. Stopka i numery stron dotyczą projektu z kart, a nie serii. */
function serCards(d, each) {
  const src = serNow(), base = serBase(), own = String(panel.title || '').replace(SER_RE, (m, k) => serMap(d).has(serKey(k)) ? '\0' : m).includes('\0');
  return d.rows.map(r => { const t = serFill(src, d, r); if (!each) t.panel.title = base; else if (!own) t.panel.title = base + ' ' + String(r[0] ?? ''); t.panel.pdfFoot = ''; t.panel.pdfNum = false; return t; });
}
async function serPdfZip(cards) {
  const files = [], stat = {}, n = Math.max(2, String(cards.length).length);
  for (const [i, c] of cards.entries()) {
    const r = await pdfBuild([c], await pdfFontBook()); Object.keys(r.stat).forEach(k => { stat[k] = stat[k] || r.stat[k]; });   // nowy zestaw krojów na plik: w każdym są tylko jego litery
    files.push({ name:String(i + 1).padStart(n, '0') + '-' + serFile(c.panel.title) + '.pdf', blob:r.blob });
  }
  return { blob:await zipFile(files), stat };
}
const serCol = i => (i > 25 ? serCol(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
/* pierwszy wiersz to nazwy kolumn; arkusz bez nagłówków dostaje litery jak w Excelu */
function serRead(all, name) {
  const has = csvHead(all) || (all.length > 1 && all[0].every(Boolean) && all[0].some(v => isNaN(csvNum(v, all.us)))), rows = (has ? all.slice(1) : all).filter(r => r.some(Boolean));
  return { name, head:has ? all[0].map(h => h.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()) : all[0].map((_, i) => serCol(i)), rows:rows.slice(0, SER_MAX), all:rows.length };
}
function serPick() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xlsm,.csv,.tsv,.txt,text/csv,text/plain';
  inp.onchange = () => { if (inp.files.length) serLoad(inp.files); };
  inp.click();
}
async function serLoad(files) {
  await csvLoad(null, files, (_, all) => {
    const d = serRead(all, files[0].name); if (!d.rows.length) { toast('W arkuszu potrzebny jest wiersz z nazwami kolumn i co najmniej jeden wiersz danych'); return ''; }
    serData = d; serOpt.row = 1; openSerial(); return '';
  });
}
/* kolejne pola układają się jedno pod drugim, w razie braku miejsca w następnej kolumnie */
function serInsert(name) {
  const label = `{${name}}`, w = Math.min(panel.width, Math.max(140, label.length * 9 + 16)), h = 28, busy = (x, y) => elements.some(e => e.type === 'text' && e.x < x + w && e.x + e.w > x && e.y < y + h && e.y + e.h > y); let x = 24, y = 24;
  while (busy(x, y)) { y += h + 8; if (y + h > panel.height) { y = 24; x += w + 8; } if (x + w > panel.width) { x = 24; break; } }
  const e = mk('text', { x:Math.min(x, Math.max(0, panel.width - w)), y, w, h, label }); elements.push(e); commit(); setSel([e.id]); refresh();
}
function openSerial() {
  if ($('#pst-modal') || ui.live) return;
  if (!serData) return serPick();
  const d = serData, pdf = !!(window.queryLocalFonts && window.CompressionStream), OUT = [...(pdf ? [['pdf', 'Jeden PDF, każdy wiersz na osobnej stronie'], ['pdfzip', 'Osobne pliki PDF w jednym ZIP']] : []), ['sheet', 'Kilka sztuk na arkuszu (druk lub PDF)'], ['png', 'Obrazy PNG w jednym ZIP'], ['jpeg', 'Obrazy JPEG w jednym ZIP']];
  const o = serOpt = { ...serOpt, row:clamp(serOpt.row, 1, d.rows.length) }; if (!OUT.some(x => x[0] === o.out)) o.out = OUT[0][0];
  let pics = {}, F = null, size = null;
  const pic = i => { if (pics[i] === undefined) pics[i] = redUse(serFill(serNow(), d, d.rows[i]))(pstPic); return pics[i]; };
  const plan = () => nupPlan(o, d.rows.map(() => size));
  const heads = d.head.map((h, i) => h && d.head.findIndex(x => serKey(x) === serKey(h)) === i ? `<button type="button" class="max-w-full truncate rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 text-[11px] text-ink-100 hover:bg-ink-700" data-ser="${i}" data-no-i18n>${esc('{' + h + '}')}</button>` : '').join('');
  pstModal({
    title:'Dokumenty seryjne z Excela', o, ok:'Zapisz', note:'Nazwę kolumny w klamrach możesz też wpisać ręcznie: w tekst, tabelę, wykres, kod QR lub kreskowy, a także w nazwę panelu, która jest wtedy nazwą pliku.',
    fields:`<div class="fld"><span class="lbl">Arkusz</span><div class="flex items-center gap-2"><span class="min-w-0 flex-1 truncate text-xs text-ink-100" title="${esc(d.name)}" data-no-i18n>${esc(d.name)}</span><button type="button" class="btn !w-auto shrink-0" data-serfile>Zmień…</button></div></div>
      <div class="fld"><span class="lbl">Pola z arkusza – kliknij, aby wstawić na panel</span><div class="flex max-h-28 flex-wrap gap-1 overflow-y-auto">${heads}</div></div>` +
      pstSel(o, 'out', 'Wynik', OUT) + pstSel(o, 'paper', 'Papier w drukarce', [['A4', 'A4'], ['A3', 'A3']]) +
      pstSel(o, 'per', 'Układ', [['real', 'Prawdziwy rozmiar (ile się zmieści)'], ['1', '1 na stronie'], ['2', '2 na stronie'], ['4', '4 na stronie'], ['6', '6 na stronie'], ['8', '8 na stronie'], ['9', '9 na stronie']]) +
      pstNum(o, 'gap', 'Odstęp między sztukami (mm)', 0, 30) + pstCheck(o, 'frame', 'Ramka do cięcia') + pstNum(o, 'row', 'Podgląd wiersza', 1, d.rows.length),
    show(q) {
      const sheet = o.out === 'sheet', W = panel.width, H = panel.height; if (!F) F = serFields(serNow(), d); size = { panel:{ width:W, height:H } };
      ['paper', 'per', 'gap'].forEach(k => q(`[data-pstrow=${k}]`).classList.toggle('hidden', !sheet)); q('[data-pst=frame]').parentElement.classList.toggle('hidden', !sheet); q('[data-pstrow=row]').classList.toggle('hidden', sheet);
      q('#pst-ok').textContent = sheet ? 'Drukuj / zapisz PDF' : 'Zapisz';
      const p = sheet ? plan() : null, i = Math.round(o.row) - 1, fit = !p || p.cells.length > 0, warn = [...F.miss].slice(0, 5).join(', ');
      q('#pst-info').textContent = !F.hit.size ? 'Na panelu nie ma jeszcze żadnego pola z arkusza' : !fit ? 'Panel w prawdziwym rozmiarze nie mieści się na tej kartce' : p ? `Dokumenty: ${d.rows.length}, strony wydruku: ${p.pages.length}` : `Dokumenty: ${d.rows.length}`;
      q('#ser-warn').innerHTML = (warn ? `<span>Tych nazw nie ma w arkuszu, zostaną bez zmian:</span> <b data-no-i18n>${esc(warn)}</b>` : '') + (d.all > d.rows.length ? `${warn ? '<br>' : ''}<span>Arkusz jest za długi – użyte zostanie pierwsze ${SER_MAX} wierszy</span>` : '');
      const s = p ? Math.min(270 / p.W, 210 / p.H) : Math.min(270 / W, 210 / H);
      q('#pst-view').innerHTML = !p || !fit ? `<svg width="${W * s}" height="${H * s}" viewBox="0 0 ${W} ${H}"><image href="${pic(p ? 0 : i)}" width="${W}" height="${H}" preserveAspectRatio="none"/></svg>` :
        `<svg width="${p.W * s}" height="${p.H * s}" viewBox="0 0 ${p.W} ${p.H}"><rect width="${p.W}" height="${p.H}" fill="#fff"/>${p.pages[0].map((n, j) => {
          if (n === null) return ''; const w = W * p.k[n], h = H * p.k[n], x = p.cells[j][0] + (p.cw - w) / 2, y = p.cells[j][1] + (p.ch - h) / 2;
          return `<image href="${pic(n % 12)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>${o.frame ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#94a3b8" stroke-width="${1 / s}"/>` : ''}`;   // przy małych etykietach wystarczy 12 różnych miniatur
        }).join('')}</svg>`;
      return F.hit.size > 0 && fit;
    },
    go() {
      if (o.out === 'sheet') return nupHtml(o, serCards(d, false));
      const base = serFile(serBase());
      if (o.out === 'png' || o.out === 'jpeg') exportZip(o.out, serCards(d, true), base + '.zip');
      else downloadPdf(false, false, { name:base + (o.out === 'pdf' ? '.pdf' : '.zip'), make:async () => serCards(d, o.out !== 'pdf'), pack:o.out === 'pdf' ? null : serPdfZip, noFont:'Bez zgody na użycie krojów pisma wybierz wynik „Kilka sztuk na arkuszu” albo obrazy' });
    }
  });
  const m = $('#pst-modal');
  m.firstElementChild.addEventListener('click', e => {
    const b = e.target.closest('[data-ser]');
    if (b) { serInsert(d.head[+b.dataset.ser]); pics = {}; F = null; m.querySelector('[data-pst=out]').dispatchEvent(new Event('input', { bubbles:true })); }
    else if (e.target.closest('[data-serfile]')) { m.remove(); serPick(); }
  });
}
