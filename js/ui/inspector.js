'use strict';
/* =====================================================================
   INSPEKTOR
   ===================================================================== */
/* Zakres suwaka dopasowany do elementu: lewy koniec = 0 / minimum, prawy = największa sensowna wartość dla jego rozmiaru
   (np. grubość obrysu i zaokrąglenie = połowa krótszego boku). Pole liczbowe obok zostaje w px i pozwala wpisać więcej. */
const SLIDER_FIT = {
  half:  e => Math.min(+e.w || 0, +e.h || 0) / 2,          // obrys, ramka, zaokrąglenie
  stroke: e => e.type === 'shape' ? shapeMaxStroke(e) : Math.min(+e.w || 0, +e.h || 0) / 2,   // obrys kształtu: przy maksimum cały kształt ma kolor obrysu (trójkąt, romb – promień okręgu wpisanego)
  h:     e => +e.h || 0,                                     // grubość linii podziału
  thalf: e => (+e.thickness || 2) / 2,                       // zaokrąglenie linii podziału
  font:  e => Math.max(100, +e.h || 0),                      // rozmiar tekstu: co najmniej 100, a w wysokim polu – do jego wysokości
  flow:  e => Math.max(20, 2 * flowBaseStroke(e)),           // grubość efektu animacji: do dwukrotności obrysu, po którym biegnie (co najmniej 20 px)
};
// grubość obrysu, po którym biegnie animacja (kształt: ograniczona do kształtu; kontener: obramowanie; linie: grubość linii)
const flowBaseStroke = e => e.type === 'shape' ? Math.min(+e.strokeWidth || 0, shapeMaxStroke(e)) : e.type === 'box' ? Math.min(+e.borderWidth || 0, Math.min(+e.w || 0, +e.h || 0) / 2) : +e.strokeWidth || 0;
const fitMax = (fit, e, min, max) => clamp(Math.ceil(SLIDER_FIT[fit](e)), +min + 1, +max);
// po zmianie rozmiaru elementu (pola Szerokość / Wysokość, grubość linii) przelicza zakresy suwaków bez przebudowy inspektora
function fitSliders() {
  const e = selected()[0]; if (!e) return;
  $$('#inspector input[type=range][data-fit]').forEach(r => { r.max = fitMax(r.dataset.fit, e, r.min, r.dataset.fmax); const n = r.nextElementSibling; if (n && n.value !== '') r.value = n.value; });
}
const F = {
  // pole liczbowe: z min i max (poza wymiarami i położeniem) jako suwak + pole liczbowe ze strzałkami, w pozostałych przypadkach samo pole
  // o.smax – stały koniec suwaka; o.fit – koniec suwaka liczony z rozmiaru zaznaczonego elementu (SLIDER_FIT)
  num: (label, prop, v, o = {}) => {
    const big = /^(x|y|w|h|width|height)$/.test(prop) || o.slider === false;
    if (o.min != null && o.max != null && !big) {
      const span = o.max - o.min, e0 = o.fit && !o.scope ? selected()[0] : null;
      const smax = e0 ? fitMax(o.fit, e0, o.min, o.max) : o.smax != null ? o.smax : span > 100 ? Math.min(o.max, +o.min + 100) : o.max;   // bez dopasowania: przy dużych zakresach suwak obejmuje pierwsze 100 jednostek
      return F.slider(label, prop, v, o.min, o.max, o.step || 1, smax, o.scope, e0 ? o.fit : '');
    }
    return `<label class="nf" title="${esc(label)}"><span>${String(label).replace(/ \(px\)$/, "")}</span><input type="number" data-prop="${prop}" data-num ${o.scope ? `data-scope="${o.scope}"` : ''} value="${esc(v)}" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} ${o.step ? `step="${o.step}"` : ''}></label>`;
  },
  // min / max – granice pola liczbowego; smin / smax – zakres suwaka (typowe wartości), gdy węższy niż pole
  slider: (label, prop, v, min, max, step = 1, smax = max, scope, fit, smin = min) => {
    const sc = scope ? ` data-scope="${scope}"` : '', lab = String(label).replace(/ \(px\)$/, ''), ft = fit ? ` data-fit="${fit}" data-fmax="${max}"` : '';
    return `<div class="fx-sl" title="${esc(label)}"><span class="lbl">${lab}</span><input type="range" data-prop="${prop}" data-num${sc}${ft} min="${smin}" max="${smax}" step="${step}" value="${esc(v)}"><input type="number" class="field" data-prop="${prop}" data-num${sc} min="${min}" max="${max}" step="${step}" value="${esc(v)}"></div>`;
  },
  text: (label, prop, v, o = {}) => `<label class="fld"><span class="lbl">${label}</span><input class="field" type="text" data-prop="${prop}" ${o.scope ? `data-scope="${o.scope}"` : ''} value="${esc(v)}" placeholder="${esc(o.ph || '')}"></label>`,
  area: (label, prop, v, o = {}) => `<label class="fld"><span class="lbl">${label}</span><textarea class="field select-text" rows="${o.rows || 2}" data-prop="${prop}" ${o.scope ? `data-scope="${o.scope}"` : ''} placeholder="${esc(o.ph || '')}">${esc(v)}</textarea></label>`,
  color: (label, prop, v, o = {}) => { const sw = o.grad || (isGradient(v) ? safeColor(v) : ''); return `<div class="fld fld-row"><span class="lbl">${label}</span><div class="flex shrink-0 items-center gap-1.5">${o.before || ''}${clrMark(prop, o.scope)}<input class="clr ${sw ? 'clr-g' : ''}" ${sw ? `style="background:${sw}"` : ''} type="color" data-prop="${prop}" ${o.scope ? `data-scope="${o.scope}"` : ''} value="${toHex(v)}"><input class="field" type="text" spellcheck="false" data-prop="${prop}" ${o.scope ? `data-scope="${o.scope}"` : ''} value="${o.grad ? '' : esc(v)}" ${o.grad ? 'placeholder="Gradient"' : ''}>${o.extra || ''}</div></div>`; },
  select: (label, prop, v, opts) => `<label class="fld"><span class="lbl">${label}</span><select class="field" data-prop="${prop}">${opts.map(([k, n]) => `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`,
  check: (label, prop, v) => `<label class="chk"><input type="checkbox" data-prop="${prop}" ${v ? 'checked' : ''}> ${label}</label>`,
  seg: (items) => `<div class="seg">${items.map(([act, icon, title, on]) => `<button data-act="${act}" title="${title}" class="${on ? 'on' : ''}">${ic(icon, 'w-4 h-4')}</button>`).join('')}</div>`
};
const sec = (id, title, body) => `<details class="sec" data-sec="${id}" ${ui.open.has(id) ? 'open' : ''}><summary>${title}${ic('chevron', 'w-3.5 h-3.5')}</summary><div class="sec-body">${body}</div></details>`;
const head = (t, sub = '', extra = '') => `<div class="sticky top-0 z-20 bg-ink-900"><div class="flex items-center justify-between gap-2 border-b border-ink-700 bg-ink-850 px-3.5 py-3"><span class="truncate text-xs font-semibold text-ink-50">${t}</span><span class="truncate font-mono text-[10px] text-ink-500">${sub}</span></div>${extra}</div>`;

function renderInspector() {
  const els = selected();
  if (!els.length) { inspector.innerHTML = REGION_TOOLS.includes(ui.tool) ? regionInspector() : COLOR_TOOLS.includes(ui.tool) ? colorToolInspector() : ui.tool !== 'select' ? toolInspector() : panelInspector(); return; }
  const e = els[0], multi = els.length > 1, t = e.type;
  const any = arr => els.some(x => arr.includes(x.type));
  const all = arr => els.every(x => arr.includes(x.type));

  const alignSeg = F.seg([['align:left','aL','Do lewej'],['align:center','aC','Wyśrodkuj poziomo'],['align:right','aR','Do prawej']]) +
                   F.seg([['align:top','aT','Do góry'],['align:middle','aM','Wyśrodkuj pionowo'],['align:bottom','aB','Do dołu']]);
  let pos = `<div class="grid grid-cols-2 gap-2">${alignSeg}</div>`;
  if (multi) pos += `<label class="fld"><span class="lbl">Wyrównaj względem</span><select class="field" data-prop="alignTo" data-scope="ui">${[['sel', 'Zaznaczenia'], ['first', 'Pierwszego zaznaczonego (klucz)'], ['panel', 'Panelu']].map(([k, n]) => `<option value="${k}" ${(ui.alignTo || 'sel') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` +
    `<div class="grid grid-cols-2 gap-2">${F.seg([['dist:h','dH','Rozłóż równo w poziomie']])}${F.seg([['dist:v','dV','Rozłóż równo w pionie']])}</div>` +
    `<div class="grid grid-cols-2 gap-2"><button class="btn" data-act="size:w" title="Szerokość jak pierwszy zaznaczony element">Ta sama szerokość</button><button class="btn" data-act="size:h" title="Wysokość jak pierwszy zaznaczony element">Ta sama wysokość</button></div>` +
    (els.length > 2 ? `<button class="btn" data-act="dist:circle" title="Środki elementów na okręgu wpisanym w ramkę zaznaczenia (w kolejności zaznaczania)">Rozłóż po okręgu</button>` : '');
  else pos += `<div class="grid grid-cols-2 gap-2">${F.num('Szerokość', 'w', e.w, { min:8 })}${F.num('Wysokość', 'h', e.h, { min:4 })}${F.num('X (px)', 'x', e.x)}${F.num('Y (px)', 'y', e.y)}</div>`;
  if (!multi && !isLine(e)) pos += `<div class="flex items-center gap-2"><div class="min-w-0 flex-1">${F.num('Obrót (°)', 'rot', e.rot || 0, { min:-360, max:360, smax:360 })}</div><button class="btn btn-sq" data-act="resetrot" title="Przywróć obrót 0°" aria-label="Resetuj obrót">${ic('undo')}</button></div>`;
  pos += F.select('Warstwa', 'layer', e.layer, (panel.layers || []).map(l => [l.id, l.name])).replace('<select', '<select title="Przenieś zaznaczone elementy do tej warstwy"');
  pos += `<div class="grid grid-cols-3 gap-2">${F.seg([['z:front','front','Na wierzch']])}${F.seg([['z:back','back','Pod spód']])}${F.seg([['lock','lock', e.locked ? 'Odblokuj' : 'Zablokuj', e.locked]])}</div>`;

  // Treść
  let content = '';
  const WS = els.every(x => x.type === t) ? PB.widgets[t] : null;   // jednorodne zaznaczenie â†’ inspektor jego widgetu
  if (!multi && WS && WS.inspector) content += WS.inspector(e, F, { any, all });  const ai = multi ? '' : sec('ai', 'Identyfikator', F.text('ID elementu', 'aiId', e.aiId, { ph:'np. btn_rot_x' }) + F.text('Opis dla czytników ekranu (aria-label)', 'ariaLabel', e.ariaLabel, { ph:'np. Adres e-mail' }) + F.area('Rola / opis (data-role)', 'aiNote', e.aiNote, { rows:3, ph:'Np. Obraca obiekt w osi X o podany kąt' }));

  // Walidacja (pola formularza wysyłane przyciskiem)
  const valid = !multi && VALIDATABLE.has(t) ? '<div class="group-title">Walidacja przy wysyłce</div>' + (
    F.check('Pole wymagane', 'required', e.required) +
    (FORMAT_TYPES.has(t) ? F.select('Format wartości', 'validate', e.validate || '', [['', 'Dowolny tekst'], ['email', 'Adres e-mail'], ['url', 'Adres www (https://…)'], ['tel', 'Numer telefonu'], ['number', 'Liczba']]) : '') +
    (e.validate === 'number' && FORMAT_TYPES.has(t) ? `<div class="grid grid-cols-2 gap-2">${F.text('Minimum', 'vmin', e.vmin, { ph: 'bez limitu' })}${F.text('Maksimum', 'vmax', e.vmax, { ph: 'bez limitu' })}</div>` : '') +
    ((e.required || e.validate) ? F.text('Własny komunikat błędu', 'vmsg', e.vmsg, { ph: e.required ? pxt('req') : pxt('f_' + e.validate) }) : '') +
    '<p class="text-[10px] leading-snug text-ink-500">Sprawdzane po kliknięciu przycisku wysyłającego formularz (w wyeksportowanym HTML): błąd pojawia się pod polem, a formularz nie jest wysyłany, dopóki pola nie są poprawne.</p>') : '';

  // Czcionka
  const font = any(HAS_TEXT) ? sec('font', 'Czcionka i tekst', `
    ${F.select('Krój', 'fontFamily', e.fontFamily, [...fontMine(), ...FONTS].map(f => [f, f]))}
    ${fontHtml(e)}
    <div class="grid grid-cols-2 items-end gap-2">
      ${F.select('Grubość', 'fontWeight', e.fontWeight, [['300','Lekka 300'],['400','Normalna 400'],['600','Półgruba 600'],['700','Gruba 700']])}
      ${F.num('Rozmiar (px)', 'fontSize', e.fontSize, { min:1, max:1920, fit:'font' })}
    </div>
    ${F.seg([['toggle:bold','bold','Pogrubienie', e.fontWeight === '700'],['toggle:italic','italic','Kursywa', e.italic],['toggle:underline','underline','Podkreślenie', e.underline],['toggle:uppercase','upper','Wielkie litery', e.uppercase]])}
    ${F.seg([['set:textAlign:left','taL','Do lewej', e.textAlign === 'left'],['set:textAlign:center','taC','Wyśrodkuj', e.textAlign === 'center'],['set:textAlign:right','taR','Do prawej', e.textAlign === 'right']])}
    <div class="grid grid-cols-2 gap-2">${F.num('Interlinia (%)', 'lineHeight', e.lineHeight, { min:20, max:1000, smax:300 })}${F.num('Odstęp liter (px)', 'letterSpacing', e.letterSpacing, { min:-50, max:500 })}</div>
    ${F.color('Kolor tekstu', 'textColor', e.textColor)}
    ${F.check('Cień tekstu', 'textShadow', e.textShadow)}`) : '';

  // Styl
  const swatches = ['transparent','#ffffff','#f3f4f6','#e5e7eb','#1f2937','#ef4444','#22c55e','#3b82f6','#2563eb','#f59e0b'];
  let style = '';
  if (any(HAS_FRAME) || any(['divider'])) {
    style += F.color(all(['divider']) ? 'Kolor linii' : 'Kolor tła', 'bgColor', e.bgColor, { before: `<button data-act="set:bgColor:transparent" title="Przezroczyste" class="ib ib-sm shrink-0 ${e.bgColor === 'transparent' ? 'on' : ''}" style="background-image:repeating-conic-gradient(#888 0 25%,#444 0 50%);background-size:8px 8px;border-radius:6px;width:28px;height:28px;border:1px solid #475569"></button>` });
  }
  if (any(HAS_ACCENT)) style += (WS && WS.accentFields ? WS.accentFields(e, F) : F.color('Kolor akcentu', 'accent', e.accent));
  if (any(HAS_FRAME)) style += `<div class="grid grid-cols-2 gap-2">${F.num('Zaokrąglenie (px)', 'radius', e.radius, { min:0, max:2000, fit:'half' })}${F.num('Obramowanie (px)', 'borderWidth', e.borderWidth, { min:0, max:200, fit:'half' })}</div>${F.color('Kolor ramki', 'borderColor', e.borderColor)}`;
  else if (any(['divider'])) style += F.num('Zaokrąglenie (px)', 'radius', e.radius, { min:0, max:200, fit:'thalf' });
  if (WS && WS.style) style += WS.style(e, F);
  style += F.num('Krycie (%)', 'opacity', e.opacity, { min:0, max:100 });
  if (els.some(x => FX_NO.includes(x.type))) style += F.check('Cień elementu', 'boxShadow', e.boxShadow);   // reszta ma ten przełącznik w zakładce Efekty

  if (all(ANN)) { if (!all(['callout','step'])) content = ''; style = annStyle(els, e); }
  const g2 = (a, b) => `<div class="grid grid-cols-2 gap-2">${a}${b}</div>`;
  const dimSec = all(['dim']) ? sec('dim', 'Wymiar', `<div class="rounded-md border border-ink-700 bg-ink-800 px-2.5 py-2 text-[11px] text-ink-300">Wartość: <b class="text-ink-50" data-no-i18n>${esc(dimText(e))}</b> <span class="text-ink-500">${panel.drawScale ? 'skala ' + esc(panel.drawScale) : '1 px = 1 jednostka'}</span></div>` +
    F.text('Własny tekst (zamiast zmierzonego)', 'text', e.text, { ph: dimValue(e) }) +
    g2(F.text('Przedrostek', 'prefix', e.prefix, { ph:'⌀ / R' }), F.text('Jednostka', 'unit', e.unit, { ph:' mm' })) +
    F.text('Tolerancja', 'tol', e.tol, { ph:'±0,5' }) +
    g2(F.num('Miejsca', 'dec', e.dec, { min:0, max:4 }), F.num('Odstęp', 'ext', e.ext, { min:0, max:2000 })) +
    g2(F.num('Tekst', 'fontSize', e.fontSize, { min:6, max:200 }), F.num('Groty', 'ah', e.ah, { min:4, max:60 })) +
    `<button class="btn" data-act="dimflip" title="Linia wymiarowa po drugiej stronie mierzonego odcinka">Zamień stronę</button>` +
    '<p class="text-[10px] leading-snug text-ink-500">Rysuj wymiar jak linię: przeciągnij od jednego mierzonego punktu do drugiego (końce przyciągają się do krawędzi i środków elementów; Shift = kąt 45°; Alt = bez przyciągania). Linia wymiarowa jest odsunięta od mierzonego odcinka, także dla kątów. Liczba wynika z długości odcinka i skali rysunku z ustawień panelu.</p>')
    : all(['dimang']) ? sec('dim', 'Kąt', `<div class="rounded-md border border-ink-700 bg-ink-800 px-2.5 py-2 text-[11px] text-ink-300">Wartość: <b class="text-ink-50" data-no-i18n>${esc(angText(e))}</b></div>` +
    (e.q3x !== undefined ? '<p class="text-[10px] leading-snug text-ink-500">Kąt liczy się sam z trzech punktów: wierzchołka, końca ramienia i trzeciego punktu (pomarańczowe uchwyty). Przeciągnij uchwyt, aby go zmienić; punkty przyciągają się do figur.</p>' + F.num('Miejsca', 'dec', e.dec, { min:0, max:4 }) + `<button class="btn" data-act="dimmanual" title="Zamienia kąt liczony z punktów na wpisywaną wartość">Wpisz kąt ręcznie</button>`
      : g2(F.num('Kąt (°)', 'ang', e.ang, { min:-359, max:359, smax:359 }), F.num('Miejsca', 'dec', e.dec, { min:0, max:4 }))) +
    F.text('Własny tekst (zamiast zmierzonego)', 'text', e.text, { ph: Math.abs(+e.ang || 0) + '°' }) +
    F.text('Tolerancja', 'tol', e.tol, { ph:'±0,5°' }) +
    g2(F.num('Promień', 'ext', e.ext, { min:10, max:3000 }), F.num('Tekst', 'fontSize', e.fontSize, { min:6, max:200 })) +
    F.num('Groty', 'ah', e.ah, { min:4, max:60 }) +
    F.check('Pokaż ramiona kąta', 'arms', e.arms) +
    `<button class="btn" data-act="dimflip" title="Kąt po drugiej stronie ramienia (zmienia znak)">Zamień stronę</button>` +
    '<p class="text-[10px] leading-snug text-ink-500">Kąt z trzech punktów: przeciągnij od wierzchołka wzdłuż pierwszego ramienia, potem kliknij trzeci punkt (drugie ramię). Punkty przyciągają się do figur, a wymiar podąża za figurami, do których jest przyczepiony.</p>') : '';
  const radSec = all(['dimrad']) ? sec('dim', 'Promień', `<div class="rounded-md border border-ink-700 bg-ink-800 px-2.5 py-2 text-[11px] text-ink-300">Wartość: <b class="text-ink-50" data-no-i18n>${esc(dimText(e))}</b> <span class="text-ink-500">${panel.drawScale ? 'skala ' + esc(panel.drawScale) : '1 px = 1 jednostka'}</span></div>` +
    F.check('Średnica (×2, ⌀)', 'dia', e.dia) +
    F.text('Własny tekst (zamiast zmierzonego)', 'text', e.text, { ph: dimValue(e) }) +
    g2(F.text('Przedrostek', 'prefix', e.prefix, { ph:'⌀ / R' }), F.text('Jednostka', 'unit', e.unit, { ph:' mm' })) +
    F.text('Tolerancja', 'tol', e.tol, { ph:'±0,5' }) +
    g2(F.num('Miejsca', 'dec', e.dec, { min:0, max:4 }), F.num('Wyprowadzenie', 'ext', e.ext, { min:0, max:2000 })) +
    g2(F.num('Tekst', 'fontSize', e.fontSize, { min:6, max:200 }), F.num('Groty', 'ah', e.ah, { min:4, max:60 })) +
    '<p class="text-[10px] leading-snug text-ink-500">Przeciągnij od środka okręgu do punktu na jego obwodzie (końce przyciągają się do środków i krawędzi elementów). Strzałka jest tylko po stronie okręgu, a napis stoi na wyprowadzeniu za nią.</p>') : '';
  const more = [];
  if (multi) more.push(`<button class="btn" data-act="group" title="Ctrl+G – grupa zaznacza się razem (Alt + klik = pojedynczy element)">Grupuj</button>`);
  more.push(`<button class="btn" data-act="grid" title="Powiel zaznaczenie w siatce kolumny × wiersze">Powiel w siatce…</button>`);
  more.push(`<button class="btn col-span-2" data-act="savecomp" title="Zapisuje zaznaczone elementy jako komponent – wstawisz go w dowolnym panelu z grupy „Komponenty” w palecie">Zapisz jako komponent…</button>`);
  if (els.some(x => x.groupId)) more.push(`<button class="btn" data-act="ungroup" title="Ctrl+Shift+G">Rozgrupuj</button>`);
  if (els.length === 2 && els.every(boolOK)) more.push(`<div class="group-title col-span-2">Operacje na kształtach</div><button class="btn" data-act="shop:union" title="Łączy oba kształty w jeden">Połącz</button><button class="btn" data-act="shop:diff" title="Dolny kształt minus górny">Odejmij</button><button class="btn" data-act="shop:inter" title="Zostawia tylko wspólny fragment">Wspólna</button>`);
  if (!multi && e.boolSrc) more.push(`<div class="group-title col-span-2">Operacja na kształtach (na żywo)</div><button class="btn" data-act="shop:union"${e.boolSrc.op === 'union' ? ' aria-pressed="true"' : ''} title="Łączy oba kształty źródłowe w jeden">Połącz</button><button class="btn" data-act="shop:diff"${e.boolSrc.op === 'diff' ? ' aria-pressed="true"' : ''} title="Dolny kształt minus górny">Odejmij</button><button class="btn" data-act="shop:inter"${e.boolSrc.op === 'inter' ? ' aria-pressed="true"' : ''} title="Zostawia tylko wspólny fragment">Wspólna</button><button class="btn" data-act="shop:release" title="Zamienia wynik z powrotem w dwa oryginalne kształty">Rozdziel na kształty</button>`);
  if (els.length === 2 && els.every(linkable)) more.push(`<button class="btn" data-act="connect" title="Ctrl+L – strzałka podąża za elementami">Połącz strzałką</button>`);
  if (!multi && linkable(e)) more.push(`<button class="btn" data-act="addchild" title="Tab – nowy blok potomny połączony strzałką (Mind Map)">${ic('plus')} Potomek</button>`);
  if (!multi && isLine(e) && (e.fromId || e.toId)) more.push(`<button class="btn" data-act="unlink" title="Odłącz oba końce od elementów">Odłącz od elementów</button>`);
  const fxHas = !els.some(x => FX_NO.includes(x.type)), animHas = !multi && all(['arrow', 'line', 'pen', 'shape', 'box']);
  const tabs = [['props', 'Właściwości', true], ['content', 'Treść', true], ['fx', 'Efekty', fxHas], ['anim', 'Animacja', animHas], ['act', 'Akcje', true]].filter(x => x[2]), cur = tabs.some(x => x[0] === ui.itab) ? ui.itab : 'props';
  // panele wszystkich zakładek są w DOM (nieaktywne ukryte) – przełączanie nie przebudowuje pól i nie gubi ich stanu
  const pane = (id, body) => `<div role="tabpanel" id="itab-${id}" aria-labelledby="itb-${id}" data-itab-pane="${id}" ${cur === id ? '' : 'hidden'}>${body}</div>`;
  const tabBar = tabs.length > 1 ? `<div role="tablist" aria-label="Sekcje panelu" class="itabs">${tabs.map(([id, n]) => `<button type="button" role="tab" id="itb-${id}" data-itab="${id}" aria-selected="${cur === id}" aria-controls="itab-${id}" tabindex="${cur === id ? 0 : -1}">${n}</button>`).join('')}</div>` : '';
  const actions = `<div class="act-grid grid grid-cols-2 gap-2"><button class="btn" data-act="dup" title="Ctrl+D">${ic('copy')} Duplikuj</button><button class="btn btn-danger" data-act="del" title="Delete">${ic('trash')} Usuń</button>${more.join('')}</div>`;
  const title = multi ? `Zaznaczono ${els.length} elementy` : TYPES[t].name;
  // zakładka „Treść”: ikona i wykres mają długie ustawienia, więc działanie po kliknięciu stoi przed nimi, żeby nie zginęło na dole
  const body = id => `<div class="sec-body itab-body${id === 'act' ? ' itab-act' : ''}">${id === 'fx' ? fxFields(els, e) : id === 'anim' ? flowFields(e) : id === 'content' ? [...(!multi && ['icon', 'chart'].includes(t) ? [goActFields(els, F), phStickField(els, F), content] : [content, goActFields(els, F), phStickField(els, F)]), valid, visFields(els, F)].filter(Boolean).join('<hr class="my-1 border-ink-700">') : `<div class="flex flex-col gap-2">${stylesHtml(els)}</div><hr class="my-1 border-ink-700">${shFields(els)}${actions}`}</div>`;
  const props = sec('pos', multi ? 'Wyrównanie' : 'Pozycja i rozmiar', pos) + ai + font + sec('style', 'Wygląd', style);
  inspector.innerHTML = head(title, multi ? '' : esc(e.aiId), tabBar) + pane('props', props) + pane('content', dimSec + radSec + body('content')) + (fxHas ? pane('fx', body('fx')) : '') + (animHas ? pane('anim', body('anim')) : '') + pane('act', body('act'));
}

/* Kolor główny adnotacji (dla „Szybkich stylów” i paska narzędzi) */
function mainColor(e) {
  if (['arrow','line','dim','dimang','dimrad','pen'].includes(e.type)) return e.stroke;
  if (e.type === 'shape') return +e.strokeWidth > 0 ? e.stroke : e.bgColor;
  return e.bgColor;
}
function applyMainColor(e, c) {
  if (['arrow','line','dim','dimang','dimrad','pen'].includes(e.type)) { e.stroke = c; if (e.sgOn) e.sgOn = false; }
  else if (e.type === 'shape') { if (+e.strokeWidth > 0) { e.stroke = c; if (e.sgOn) e.sgOn = false; } else e.bgColor = c; }
  else if (e.type === 'callout') { e.bgColor = c; e.stroke = c; if (e.sgOn) e.sgOn = false; e.textColor = contrast(c); }
  else if (e.type === 'step') { e.bgColor = c; e.textColor = contrast(c); }
}
const QS = ['#ef4444','#f97316','#f59e0b','#eab308','#22c55e','#14b8a6','#3b82f6','#8b5cf6','#ec4899','#111827','#6b7280','#ffffff'];
const quickStyles = cur => `<div class="grid grid-cols-6 gap-1.5">${QS.map(c => `<button data-act="qs:${c}" title="${c}" class="h-7 rounded-md border ${String(cur).toLowerCase() === c ? 'border-white ring-2 ring-brand' : 'border-ink-600'} hover:scale-105" style="background:${c}"></button>`).join('')}</div>`;
const HEADS = [['none','Brak'],['triangle','Trójkąt'],['open','Strzałka otwarta'],['dot','Kropka']];

const drawColorField = () => F.color('Kolor', 'color', ui.draw.color, { scope:'draw', grad:ui.draw.grad ? gradStr(ui.draw.grad) : '' });
function colorToolInspector() {
  const fill = ui.tool === 'fill';
  return head(fill ? 'Wypełnij' : 'Selektor kolorów', fill ? 'F' : 'I') +
    sec('t-qs', 'Kolor', quickStyles(ui.draw.color)) +
    sec('t-props', 'Aktualny kolor', drawColorField()) +
    `<p class="px-3.5 py-3 text-[11px] leading-relaxed text-ink-500">${fill
      ? 'Kliknij element, aby wypełnić go aktualnym kolorem (linie, strzałki i pióro zmieniają kolor linii). Kliknięcie pustego tła zmienia kolor tła panelu. Zablokowany obraz tła jest pomijany.'
      : 'Kliknij dowolny punkt ekranu, aby pobrać jego kolor (jak zakraplacz w Paint). Pobrany kolor staje się kolorem rysowania i wypełniania. W przeglądarkach bez tej funkcji kliknij element na płótnie.'}</p>`;
}
function toolInspector() {
  const t = TOOLS[ui.tool];
  return head('Narzędzie: ' + t.name, 'rysowanie') +
    sec('t-qs', 'Szybkie style', quickStyles(ui.draw.color)) +
    sec('t-props', 'Właściwości narzędzia', drawColorField() + F.num('Grubość linii (px)', 'width', ui.draw.width, { scope:'draw', min:1, max:400 })) +
    `<p class="px-3.5 py-3 text-[11px] leading-relaxed text-ink-500">Przeciągnij po płótnie, aby narysować (kliknięcie wstawia domyślny kształt). Shift – kąt 45° / kwadrat. Esc – powrót do wyboru. Pinezka na pasku utrzymuje narzędzie aktywne.</p>`;
}
// tryb wybranego punktu splajnu: gładki (lustrzane styczne), niezależny (każda strona osobno), ostry (narożnik); wymaga klikniętego punktu (ui.pv)
function tanModes(els, e) {
  const on = els.length === 1 && ui.pv && ui.pv.id === e.id && ui.pv.i < (e.pts || []).length, cur = on ? (e.tm || [])[ui.pv.i] || 's' : null;
  const b = (m, name, tip) => `<button class="btn ${cur === m ? 'btn-on' : ''}" data-act="tanmode:${m}" aria-pressed="${cur === m}" title="${tip}" ${on ? '' : 'disabled'}>${name}</button>`;
  return `<div class="flex flex-col gap-1"><span class="lbl">Tryb wybranego punktu</span><div class="grid grid-cols-3 gap-1.5">` +
    b('s', 'Gładki', 'Styczne po obu stronach punktu są lustrzane – krzywa płynie przez punkt') +
    b('f', 'Niezależny', 'Każdy uchwyt stycznej porusza się osobno – krzywa może zmienić kierunek w punkcie') +
    b('c', 'Ostry', 'Narożnik bez wygięcia – krzywa łamie się w tym punkcie') + '</div>' +
    (on ? '' : '<p class="text-[11px] leading-snug text-ink-500">Kliknij punkt na krzywej, aby zmienić jego tryb.</p>') + '</div>';
}
function annStyle(els, e) {
  const all = a => els.every(x => a.includes(x.type));
  const dash = F.select('Styl linii', 'dash', e.dash, [['solid','Ciągła'],['dashed','Kreskowana'],['dotted','Kropkowana']]);
  let s = all(['blur']) ? '' : quickStyles(e.sgOn && sgMain(e) ? '' : mainColor(e));
  if (all(['arrow','line'])) s += strokeColor('Kolor linii', e) + F.num('Grubość (px)', 'strokeWidth', e.strokeWidth, { min:1, max:400 }) + dash +
    `<div class="grid grid-cols-2 gap-2">${F.select('Początek', 'headStart', e.headStart, HEADS)}${F.select('Koniec', 'headEnd', e.headEnd, HEADS)}</div><button class="btn" data-act="swapheads">Zamień końce</button>` +
    `<button class="btn" data-act="straighten" ${(+e.ox || +e.oy) ? '' : 'disabled'} title="Usuń krzywiznę (pomarańczowy punkt na środku linii wygina ją)">Wyprostuj linię</button>`;
  else if (all(['dim', 'dimang', 'dimrad'])) s += strokeColor('Kolor linii', e) + F.num('Grubość', 'strokeWidth', e.strokeWidth, { min:1, max:20, step:.5 }) +
    F.select('Styl linii', 'dash', e.dash, [['solid','Ciągła'],['dashed','Kreskowana'],['dotted','Kropkowana']]);
  else if (all(['shape'])) s += F.select('Kształt', 'shape', e.shape, e.shape === 'custom' ? [...SHAPE_LIST, ['custom', 'Własny kształt']] : SHAPE_LIST) +
    F.color('Wypełnienie', 'bgColor', e.bgColor) + strokeColor('Obrys', e) +
    // zaokrąglenie: prostokąt / trójkąt / romb – promień narożnika do pełnego zaokrąglenia; elipsa – brak narożników; kształty z listy – narożniki ostre lub zaokrąglone
    `<div class="grid grid-cols-2 gap-2">${F.num('Grubość obrysu', 'strokeWidth', e.strokeWidth, { min:0, max:400, fit:'stroke' })}${
      e.shape === 'ellipse' ? '' : SHAPES[e.shape] ? F.select('Narożniki', 'radius', +e.radius > 0 ? String(e.radius) : '0', [['0', 'Ostre'], [String(+e.radius > 0 ? e.radius : 6), 'Zaokrąglone']])
        : F.num('Zaokrąglenie', 'radius', e.radius, { min:0, max:2000, fit:'stroke' })}</div>` + dash +
    (all(['shape']) && els.every(x => starOf(x)) ? `<div class="grid grid-cols-2 gap-2">${F.num('Ramiona', 'starN', starOf(e).n, { min:3, max:12 })}${F.num('Głębokość (%)', 'starRi', starOf(e).ri, { min:10, max:95 })}</div><p class="text-[11px] leading-snug text-ink-500">Żółty punkt na płótnie ustawia głębokość gwiazdy.</p>` : '') +
    (all(['shape']) && els.every(x => !SHAPES[x.shape] && x.shape !== 'ellipse') ? '<p class="text-[11px] leading-snug text-ink-500">Żółty punkt w rogu ustawia zaokrąglenie narożników.</p>' : '');
  else if (all(['callout'])) s += F.color('Wypełnienie', 'bgColor', e.bgColor) + strokeColor('Obrys', e) +
    `<div class="grid grid-cols-2 gap-2">${F.num('Grubość obrysu', 'strokeWidth', e.strokeWidth, { min:0, max:200, fit:'half' })}${F.num('Zaokrąglenie', 'radius', e.radius, { min:0, max:2000, fit:'half' })}</div>` +
    `<p class="text-[11px] leading-snug text-ink-500">Pomarańczowy punkt na płótnie ustawia, gdzie wskazuje dymek.</p>`;
  else if (all(['step'])) s += F.color('Wypełnienie', 'bgColor', e.bgColor) + strokeColor('Obrys', e) + F.num('Grubość obrysu', 'strokeWidth', e.strokeWidth, { min:0, max:200, fit:'half' });
  else if (all(['pen'])) s += strokeColor('Kolor linii', e) + F.num('Grubość (px)', 'strokeWidth', e.strokeWidth, { min:1, max:400 }) + dash +
    (all(['pen']) && els.every(x => x.spline) ? F.num('Wygładzenie (%)', 'splT', e.splT ?? 100, { min:0, max:200 }) + F.check('Zamknij krzywą', 'splClosed', e.splClosed) :
      all(['pen']) && els.every(x => x.poly) ? F.check('Zamknij linię łamaną', 'splClosed', e.splClosed) : '') +
    (all(['pen']) && els.every(x => x.poly) ? F.color('Wypełnienie', 'bgColor', e.bgColor ?? 'transparent') + (e.splClosed ? '' :
      `<div class="grid grid-cols-2 gap-2">${F.select('Początek', 'headStart', e.headStart || 'none', HEADS)}${F.select('Koniec', 'headEnd', e.headEnd || 'none', HEADS)}</div><button class="btn" data-act="swapheads">Zamień końce</button>`) : '') +
    (all(['pen']) && els.every(x => x.spline) ? '<p class="text-[11px] leading-snug text-ink-500">Kliknięty punkt pokazuje fioletowe uchwyty styczne – przeciągnij je, aby wygiąć krzywą w tym miejscu.</p>' +
      tanModes(els, e) +
      `<button class="btn" data-act="tanreset" ${els.some(x => ['tn', 'ti', 'tm'].some(k => (x[k] || []).some(Boolean))) ? '' : 'disabled'}>Przywróć automatyczną krzywiznę</button>` : '') +
    (all(['pen']) && els.every(x => !x.poly) ? '<button class="btn" data-act="pensimp" title="Zamienia odręczny rysunek na splajn z kilkoma punktami, które można przesuwać">Uprość do splajnu (edycja punktów)</button>' : '') +
    (all(['pen']) && els.every(x => x.poly) ? '<p class="text-[11px] leading-snug text-ink-500">Przeciągnij punkt, aby go przesunąć (Shift = kąt co 45°). Kropka na środku odcinka dodaje punkt, dwuklik na punkcie usuwa go.</p>' : '');
  else if (all(SG_FOR)) s += strokeColor('Obrys', e);   // kształty i linie zaznaczone razem: wspólny kolor lub gradient
  else if (all(['blur'])) s += F.select('Tryb ukrywania', 'mode', e.mode || 'gauss', BLUR_MODES.map(m => [m[0], m[1]])) +
    ((e.mode || 'gauss') === 'solid' ? F.color('Kolor zamazania', 'maskColor', e.maskColor || '#000000') : F.num('Siła efektu (%) – skaluje się z wysokością', 'power', e.power ?? 100, { min:1, max:1000 })) +
    F.num('Zaokrąglenie', 'radius', e.radius, { min:0, max:2000, fit:'half' }) + `<p class="text-[10px] text-ink-500">Obszar jest automatycznie powiększany o ${BLUR_PAD} px z każdej strony.</p>` +
    '<button class="btn" data-act="redact" title="Treść pod zasłoną znika z projektu i ze wszystkich zapisanych plików">Usuń treść na stałe</button><p class="text-[10px] leading-snug text-ink-500">Bez tego zasłona tylko przykrywa: w HTML, PDF, SVG i JSON dane pod nią da się odczytać. Tekst i tabele pod zasłoną zamienią się w obraz.</p>';
  s += F.num('Krycie (%)', 'opacity', e.opacity, { min:0, max:100 });
  // „Cień” jest w zakładce Efekty (Cień prosty), żeby nie dublować przełącznika
  return s;
}

// rozmiary w naturalnym położeniu; drugie daje przełącznik „Pionowo / Poziomo”, więc nie ma osobnych przycisków „pion” i „poziom”
const PAPER_SIZES = [['A5','559x794'],['A4','794x1123'],['A3','1123x1587'],['A2','1587x2245']], SCREEN_SIZES = [['Okno','580x340'],['Kwadrat','800x800'],['Desktop','1280x720'],['Full HD','1920x1080']];
const sizeIs = s => { const [w, h] = s.split('x').map(Number), H = phH(); return (panel.width === w && H === h) || (panel.width === h && H === w); };
// kolejny rozmiar z tej samej grupy zostaje w położeniu wybranym wcześniej (np. A4 poziomo → A3 poziomo)
function sizePick(list, s) {
  const [w, h] = s.split('x').map(Number), cur = list.find(x => sizeIs(x[1])), turned = !!cur && panel.width !== +cur[1].split('x')[0];
  return turned ? [h, w] : [w, h];
}
const sizeBtn = (n, s, act) => `<button class="btn !px-1 ${sizeIs(s) ? 'btn-on' : ''}" data-act="${act}" aria-pressed="${sizeIs(s)}" title="${s.replace('x', ' × ')} px">${n}</button>`;
const sizeBtns = (list, cols) => `<div class="grid ${cols} gap-1.5">${list.map(([n, s]) => sizeBtn(n, s, 'preset:' + s)).join('')}</div>`;
const orientBtn = (id, name, on, box) => `<button class="btn ${on ? 'btn-on' : ''}" data-act="orient:${id}" aria-pressed="${on}"><span class="shrink-0 rounded-[2px] border-[1.5px] border-current ${box}" aria-hidden="true"></span>${name}</button>`;
function panelInspector() {
  return head('Panel', `${panel.width} × ${panel.height} px`) +
    sec('p-main', 'Wymiary i tło', `
      ${F.text('Nazwa panelu', 'title', panel.title, { scope:'panel' })}
      <div class="grid grid-cols-2 gap-2">${F.num('Szerokość', 'width', panel.width, { scope:'panel', min:1, max:3840 })}${F.num('Wysokość', 'height', panel.height, { scope:'panel', min:1, max:3840 })}</div>
      <div class="grid grid-cols-2 gap-1.5" role="group" aria-label="Położenie panelu">${orientBtn('p', 'Pionowo', panel.width < phH(), 'h-3.5 w-2.5')}${orientBtn('l', 'Poziomo', panel.width > phH(), 'h-2.5 w-3.5')}</div>
      ${F.color('Kolor tła', 'bgColor', panel.bgColor, { scope:'panel', before:`<button data-act="panelclear" title="Przezroczyste tło" aria-label="Przezroczyste tło" aria-pressed="${panel.bgColor === 'transparent'}" class="ib ib-sm shrink-0 ${panel.bgColor === 'transparent' ? 'on ring-2 ring-brand' : ''}" style="background-image:repeating-conic-gradient(#888 0 25%,#444 0 50%);background-size:8px 8px;border-radius:6px;width:28px;height:28px;border:1px solid #475569"></button>` })}
      <div class="group-title !pb-0">Ekran komputera</div>
      ${sizeBtns(SCREEN_SIZES, 'grid-cols-4')}
      <div class="group-title !pb-0">Arkusze do druku</div>
      ${sizeBtns(PAPER_SIZES, 'grid-cols-4')}
      <p class="text-[10px] leading-snug text-ink-500">Arkusze A liczone przy 96 DPI (A4 = 794 × 1123 px).</p>
      <div class="group-title !pb-0">Telefon i tablet</div>
      ${phHtml()}`) +
    sec('p-theme', 'Motywy kolorystyczne', `${tabs.length > 1 ? `<label class="chk"><input type="checkbox" data-act="themeall" ${ui.themeAll ? 'checked' : ''}> Zmieniaj wszystkie otwarte karty</label>${!ui.themeAll && clrMates().length ? '<p class="text-[10px] leading-snug text-ink-500">Karty mają wspólną listę kolorów. Zmieni się razem z motywem, gdy zaznaczysz to pole.</p>' : ''}` : ''}<button type="button" class="btn${panel.theme ? '' : ' btn-on'}" data-act="themeoff" aria-pressed="${!panel.theme}" title="Przywraca kolory sprzed motywu; zmienione potem ręcznie zostają">Bez motywu</button><div class="grid grid-cols-2 gap-1.5">${THEMES.map(t => themeBtn(t)).join('')}</div>${themeOwnHtml()}<label class="chk"><input type="checkbox" data-act="themeann" ${panel.themeAnn ? "checked" : ""}> Zmieniaj też rysunki</label><p class="text-[10px] leading-snug text-ink-500">Kolory elementów są dobierane wg roli (akcent, tło, tekst, obrys). Zmianę cofniesz przez Ctrl+Z.</p>`) +
    sec('p-colors', 'Kolory projektu', clrHtml()) +
    sec('p-canvas', 'Marginesy i dopasowanie', `<div class="flex items-end gap-2"><label class="fld w-24 shrink-0"><span class="lbl">Margines (px)</span><input class="field" type="number" id="margin-val" min="1" max="1000" value="${ui.margin || 40}" title="O ile px powiększyć płótno z każdej strony"></label><button class="btn min-w-0 flex-1" data-act="panel:margin" title="Powiększa płótno z każdej strony o podany margines i przesuwa elementy – miejsce na strzałki i numery kroków">${ic('plus')} Dodaj margines</button></div><button class="btn" data-act="panel:fit" title="Ustawia rozmiar panelu dokładnie na obrys wszystkich elementów (bez marginesu)">${ic('fit')} Dopasuj panel do zawartości</button>`) +
    sec('p-scale', 'Skala rysunku (wymiary)', `
      <label class="fld"><span class="lbl">Skala</span><select class="field" data-prop="drawScale" data-scope="panel"><option value="" ${!panel.drawScale ? 'selected' : ''}>Brak (1 px = 1 jednostka)</option>${DRAW_SCALES.map(k => `<option value="${k}" ${panel.drawScale === k ? 'selected' : ''}>${k}${k === '1:1' ? ' (papier w rzeczywistym rozmiarze)' : ''}</option>`).join('')}</select></label>
      <p class="text-[10px] leading-snug text-ink-500">Dotyczy narzędzia „Wymiar” (D). Przy skali 1:1 arkusz A3 poziomo (1587 × 1123 px) odpowiada 420 × 297 mm; wymiar narysowany na rysunku 1:5 pokazuje długość rzeczywistą (pięciokrotnie większą). Po zmianie skali wszystkie wymiary przeliczają się same.</p>`) +
    sec('p-mobile', 'Eksport HTML na telefonie', `
      <label class="fld"><span class="lbl">Tryb mobilny (wąski ekran)</span><select class="field" data-prop="mobileMode" data-scope="panel">${[['fixed', 'Stały rozmiar (jak dotąd)'], ['scale', 'Skalowanie do szerokości ekranu'], ['stack', 'Układ jednokolumnowy (elementy jeden pod drugim)']].map(([k, n]) => `<option value="${k}" ${(panel.mobileMode || 'fixed') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${panel.mobileMode === 'stack' ? `<label class="chk"><input type="checkbox" data-prop="stackHideDecor" data-scope="panel" ${panel.stackHideDecor === true ? 'checked' : ''}> Ukryj kontenery bez tekstu (tła, karty)</label>` : ''}
      <p class="text-[10px] leading-snug text-ink-500">Dotyczy tylko eksportu HTML (nie PNG / PDF). Układ jednokolumnowy sortuje elementy od góry do dołu, a w tym samym rzędzie od lewej (strzałki i adnotacje są ukrywane; przy układzie dwukolumnowym kolejność może wymagać ręcznej korekty pozycji); pola, formuły i wykresy działają jak na komputerze.</p>`) +
    sec('p-card', 'Strona z kilku kart', `
      <label class="chk"><input type="checkbox" data-prop="inMenu" data-scope="panel" ${panel.inMenu !== false ? 'checked' : ''}> Pokaż tę kartę w menu strony</label>
      <p class="text-[10px] leading-snug text-ink-500">Dotyczy eksportu wszystkich kart do jednej strony („Zapisz” → HTML → „Wszystkie karty – strona z menu”). Nazwa w menu to nazwa karty, a kolejność jest taka jak na pasku kart. Menu pojawia się od dwóch kart; do karty spoza menu prowadzi przycisk z akcją „Przejdź do karty”.</p>
      <label class="fld"><span class="lbl">Karty zmieniają się same</span><select class="field" data-prop="siteAuto" data-scope="panel">${[0, ...AUTO_SEC].map(s => `<option value="${s || ''}" ${s === siteSec() ? 'selected' : ''}>${s ? `co ${s} s` : 'Nie'}</option>`).join('')}</select></label>
      <p class="text-[10px] leading-snug text-ink-500">Np. na ekranie w recepcji: zapisana strona pokazuje w kółko karty z menu. Gdy w menu jest mniej niż dwie karty, zmieniają się wszystkie. Po kliknięciu lub pisaniu karta czeka co najmniej minutę, a przycisk w rogu zatrzymuje zmianę. Ustawienie jest wspólne dla wszystkich kart.</p>
      <label class="chk"><input type="checkbox" data-prop="siteFit" data-scope="panel" ${siteFull() ? 'checked' : ''}> Dopasuj karty do całego ekranu</label>
      <p class="text-[10px] leading-snug text-ink-500">Na zapisanej stronie każda karta powiększa się albo zmniejsza tak, żeby wypełnić okno. Proporcje zostają, a wolne miejsce obok dostaje kolor tła karty. Klawisz F11 w przeglądarce włącza pełny ekran. Na telefonie działa ustawienie z sekcji „Eksport HTML na telefonie”. Dotyczy wszystkich kart.</p>`) +
    sec('p-share', 'Udostępnianie strony', `
      ${F.area('Opis strony', 'desc', panel.desc || '', { scope:'panel', rows:3, ph:'Jedno lub dwa zdania o stronie' })}
      ${F.text('Adres obrazka', 'shareImg', panel.shareImg || '', { scope:'panel', ph:'https://…/obrazek.png' })}
      <p id="share-bad" role="status" class="text-[10px] leading-snug text-amber-300" ${shareBad() ? '' : 'hidden'}>Wpisz pełny adres obrazka z internetu, zaczynający się od https://. Inny adres nie trafi do strony.</p>
      <p class="text-[10px] leading-snug text-ink-500">Dotyczy zapisanego HTML umieszczonego w internecie. Po wysłaniu linku komunikatory i portale mogą pokazać nazwę panelu, opis i obrazek, a wyszukiwarki opis. Najlepiej: opis do 160 znaków, obrazek PNG lub JPG 1200 × 630 px. Na stronie z kilku kart liczy się pierwsza karta, która ma opis lub obrazek.</p>`) +
    sec('p-notes', 'Notatki do prezentacji', `
      ${F.area('Notatki do tej karty', 'notes', panel.notes || '', { scope:'panel', rows:6, ph:'Co chcesz powiedzieć przy tej karcie' })}
      <p class="text-[10px] leading-snug text-ink-500">Widać je tylko w oknie prowadzącego: w prezentacji (Alt+Enter) naciśnij N. Zapisuje je autozapis i plik projektu (.json). Do HTML, zwykłego PDF i na obrazy nie trafiają, więc odbiorca ich nie zobaczy.</p>
      <button class="btn w-full justify-center" data-act="notespdf" title="Dla prowadzącego: miniatura każdej karty i jej notatki, gotowe do druku">${ic('download')} Zapisz notatki do PDF</button>`) +
    sec('p-pdf', 'Stopka w PDF', `
      <label class="fld"><span class="lbl">Tekst stopki</span><input class="field" type="text" data-prop="pdfFoot" data-scope="panel" value="${esc(panel.pdfFoot || '')}" placeholder="np. nazwa firmy"></label>
      <label class="chk"><input type="checkbox" data-prop="pdfNum" data-scope="panel" ${panel.pdfNum === true ? 'checked' : ''}> Numer strony („Strona 2 z 5”)</label>
      <p class="text-[10px] leading-snug text-ink-500">Na dole każdej strony przy „Zapisz” → PDF → „Wszystkie karty”. Ustawienie jest wspólne dla wszystkich otwartych kart. Pod stopką panel jest odrobinę zmniejszany, żeby nic nie zasłaniała.</p>`) +
    sec('p-form', 'Dane formularza', `
      <label class="chk"><input type="checkbox" data-prop="remember" data-scope="panel" ${panel.remember === true ? 'checked' : ''}> Pamiętaj wpisane dane po odświeżeniu strony</label>
      <p class="text-[10px] leading-snug text-ink-500">Dotyczy wyeksportowanego HTML. Dane zostają tylko w przeglądarce osoby, która je wpisała, i znikają po wysłaniu formularza albo po kliknięciu przycisku z akcją „Wyczyść pola formularza”. Hasła, pliki i podpisy nigdy nie są zapisywane. Nie włączaj na wspólnym komputerze: następna osoba zobaczy wpisane dane. Kilka paneli na jednej stronie musi mieć różne nazwy.</p>`) +
    sec('p-locale', 'Język i format panelu', `
      <label class="fld"><span class="lbl">Język panelu</span><select class="field" data-prop="locale" data-scope="panel">${PANEL_LOCALES.map(([k, n]) => `<option value="${k}" ${panelLoc() === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <p class="text-[10px] leading-snug text-ink-500">Ustala nazwy miesięcy i dni w kalendarzu, zapis liczb w formułach i wykresach, język strony (atrybut lang) oraz komunikaty wbudowane w pola. Teksty, które wpisujesz w panelu, zostają bez zmian – tłumaczysz je sam. Język interfejsu edytora zmienia przycisk u góry.</p>`) +
    sec('p-a11y', 'Dostępność', a11yHtml()) +
    sec('p-guides', 'Linijki i prowadnice', `<p class="text-[11px] leading-snug text-ink-400">Przeciągnij z linijki (góra / lewo), aby dodać prowadnicę. Przeciągnij prowadnicę z powrotem na linijkę, aby ją usunąć. Elementy można odkładać także poza panelem – służą wtedy jako pomoc robocza i nie trafiają do eksportu.</p><button class="btn" data-act="clearguides" ${(panel.guides || []).length ? '' : 'disabled'}>Usuń wszystkie prowadnice (${(panel.guides || []).length})</button>`) +
    `<p class="px-3.5 py-3 text-[11px] leading-relaxed text-ink-500">Kliknij element na płótnie, aby edytować jego właściwości. Przeciągnij po pustym obszarze, aby zaznaczyć kilka elementów.</p>`;
}

function buildPalette() {
  const meta = id => id.startsWith('stamp:') ? { icon:STAMPS[id.slice(6)].icon, name:STAMPS[id.slice(6)].name, pl:STAMPS[id.slice(6)].pl } : TOOLS[id] ? { icon:TOOLS[id].icon, name:TOOLS[id].name, pl:TOOLS[id].name } : { icon:PB.widgets[id].icon || id, name:TYPES[id].name, pl:TYPES[id].pl };
  $('#palette').innerHTML =
    GROUPS.map(([g, types]) => `<div class="group-title">${g}</div><div class="grid grid-cols-2 gap-2">` +
      types.map(t => { const m = meta(t); return `<button class="tile" draggable="true" data-type="${t}" title="${esc(m.pl)}">${ic(m.icon, 'w-5 h-5')}<span>${m.name}</span></button>`; }).join('') + '</div>').join('');
  if (typeof renderComponents === 'function') renderComponents();   // lista zapisanych komponentów pod grupami
}

/* =====================================================================
   ODŚWIEŻANIE UI
   ===================================================================== */
function renderTop() {
  $('#btn-undo').disabled = hi <= 0; $('#btn-redo').disabled = hi >= hist.length - 1;
}
function renderStatus() {
  const s = selected();
  const outN = elements.filter(e => !inPanel(e)).length;
  const th = ui.tool !== 'select' && typeof TOOL_HINT !== 'undefined' && TOOL_HINT[ui.tool];   // podpowiedź skrótów aktywnego narzędzia
  $('#status').textContent = `Panel ${panel.width}×${panel.height}px · ${elements.length} el.` + (outN ? ` (${outN} poza panelem – nie trafi do eksportu)` : '') +
    (s.length === 1 ? ` · ${TYPES[s[0].type].name} „${s[0].aiId}” (${s[0].x}, ${s[0].y}) ${s[0].w}×${s[0].h}` : s.length > 1 ? ` · zaznaczono ${s.length}` : '');
  $('#tool-hint').textContent = th || '';
}
function renderLeftTabs() {
  ['add','layers'].forEach(k => {
    $('#pane-' + k).classList.toggle('hidden', ui.ltab !== k);
    const b = $('#tab-' + k), on = ui.ltab === k;
    b.classList.toggle('border-brand', on); b.classList.toggle('text-ink-50', on);
    b.classList.toggle('border-transparent', !on); b.classList.toggle('text-ink-400', !on);
  });
}
function refresh() { renderBoard(); renderInspector(); renderLayers(); renderFtb(); renderRegionBar(); renderStatus(); renderTop(); syncToolbar(); fndRefresh(); }
const CASES = [['lower','lower case'],['upper','UPPER CASE'],['title','Title Case'],['sentence','Sentence case'],['camel','lowerCamelCase'],['pascal','UpperCamelCase'],['snake','snake_case'],['kebab','kebab-case'],['constant','CONSTANT_CASE']];
// wielkość liter bez zmiany znaczników tekstu formatowanego oraz znaków i zdjęć w quizie
function caseText(el, kind) {
  const s = String(el.label ?? '');
  if (el.type === 'text' && el.rich) {
    const body = new DOMParser().parseFromString('<body>' + s, 'text/html').body, w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode, m = /^(\s*)([\s\S]*?)(\s*)$/.exec(n.nodeValue); if (m[2]) n.nodeValue = m[1] + caseConv(kind, m[2]) + m[3]; }
    return body.innerHTML;
  }
  if (el.type !== 'quiz') return caseConv(kind, s);
  return s.split('\n').map((l, i) => {
    if (i && QUIZ_PIC.test(l) || /^\s*#/.test(l)) return l;
    const m = /^(\s*[*\-=>]?\s*)(.*)$/.exec(l), to = v => caseConv(kind, v); return m[1] + (/=/.test(m[1]) ? m[2].split('|').map(v => to(v.trim())).join(' | ') : to(m[2]));
  }).join('\n');
}
function caseConv(kind, s) {
  s = String(s ?? '');
  const words = t => (t.replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, '$1 $2').match(/[\p{L}\p{N}]+/gu) || []).map(w => w.toLowerCase());
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
  return s.split('\n').map(line => {
    switch (kind) {
      case 'lower': return line.toLowerCase();
      case 'upper': return line.toUpperCase();
      case 'title': return line.toLowerCase().replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
      case 'sentence': { const l = line.toLowerCase(); return l.replace(/\p{L}/u, c => c.toUpperCase()); }
      case 'camel': return words(line).map((w, i) => i ? cap(w) : w).join('');
      case 'pascal': return words(line).map(cap).join('');
      case 'snake': return words(line).join('_');
      case 'kebab': return words(line).join('-');
      case 'constant': return words(line).join('_').toUpperCase();
    }
    return line;
  }).join('\n');
}
/* Zaznaczenie: odświeża tylko elementy, którym zmienił się stan (ramka, uchwyty), zamiast przebudowywać całą planszę.
   Przy dużych zmianach (np. zaznacz wszystko) wraca do pełnego odświeżenia. */
function setSel(ids) {
  const old = selIds, tcId = ui.tc && ui.tc.id;
  ui.caseMenu = false; selIds = ids;
  if (ids.length === 1 && byId(ids[0]) && tabHid(byId(ids[0]))) { tabShow(byId(ids[0])); return refresh(); }   // element z innej zakładki (lista warstw, wyszukiwanie)
  if (ui.hideOff && ids.length === 1 && ui.offSet && ui.offSet.has(ids[0])) { ui.hideOff = false; return refresh(); }   // wybrany element musi być widoczny
  if (ui.tc && !(ids.length === 1 && ids[0] === ui.tc.id)) ui.tc = null;
  if (ui.live || ui.crop || ui.tc || tcId) return refresh();
  const was = new Set(old), now = new Set(ids), hit = new Set();
  const handles = old.length === 1 || ids.length === 1;               // uchwyty są tylko przy pojedynczym zaznaczeniu
  old.forEach(i => { if (handles || !now.has(i)) hit.add(i); });
  ids.forEach(i => { if (handles || !was.has(i)) hit.add(i); });
  if (hit.size > 40) return refresh();
  /* plansza musi odpowiadać liście elementów (po dodaniu / usunięciu elementu wywołujący polega na pełnym odświeżeniu) */
  const shown = elements.filter(e => !isHid(e)).length;
  if (board.querySelectorAll(':scope > .el').length !== shown) return refresh();
  const todo = [];
  for (const i of hit) {
    const e = elements.find(x => x.id === i), n = board.querySelector(`.el[data-id="${i}"]`);
    if (e ? (!isHid(e) && !n) : n) return refresh();                  // brak węzła dla widocznego elementu lub „duch” po usuniętym
    if (e && n) todo.push(e);
  }
  todo.forEach(refreshEl);
  $$('.layer.is-sel', layersList).forEach(n => { if (!now.has(n.dataset.id)) n.classList.remove('is-sel'); });   // lista warstw: tylko podświetlenie
  ids.forEach(i => { const n = layersList.querySelector(`.layer[data-id="${i}"]`); if (n) n.classList.add('is-sel'); });
  renderInspector(); renderFtb(); renderRegionBar(); renderStatus(); renderTop(); syncToolbar();
}
function setZoom(z) {
  ui.zoom = clamp(Math.round(z * 100) / 100, .1, 4);
  $('#zoom-label').textContent = Math.round(ui.zoom * 100) + '%';
  // Podgląd zmienia tylko skalę: narysowany od nowa straciłby wpisany tekst i zatrzymał film
  if (ui.live && board.dataset.live === activeTab) boardScale(); else renderBoard();
  renderFtb(); renderRegionBar();
}
function fitZoom() {
  const z = Math.min((area.clientWidth - 112) / panel.width, (area.clientHeight - 140) / (ui.live ? phH() : panel.height), 1.5);
  setZoom(Math.floor(z * 20) / 20);
  centerBoard();
}
function centerBoard() {
  const r = stage.getBoundingClientRect(), a = area.getBoundingClientRect();
  area.scrollLeft += (r.left + r.width / 2) - (a.left + a.width / 2);
  area.scrollTop += (r.top + r.height / 2) - (a.top + a.height / 2);
  drawRulers();
}

/* =====================================================================
   OPERACJE NA ELEMENTACH
   ===================================================================== */
function addEl(id, x, y) {
  const st = id.startsWith('stamp:') ? STAMPS[id.slice(6)] : null;
  if (st) id = 'box';
  const t = TOOLS[id], type = t ? t.type : id;
  const el = PB.i18n.el(mk(type, st ? { textAlign:'center', fontWeight:'700', fontSize:15, vMid:true, ...st.props } : t ? t.make() : {}));
  if (isLine(el)) setLineEnds(el, x - 60, y, x + 60, y);
  else {
    const sn = v => ui.grid && !t ? Math.round(v / GRID) * GRID : Math.round(v);
    el.x = Math.max(0, sn(x - el.w / 2)); el.y = Math.max(0, sn(y - el.h / 2));
  }
  if (type === 'box' && !st) elements.unshift(el); else elements.push(el);   // kontener idzie pod spód, stempel na wierzch
  commit(); setSel([el.id]);
  return el;
}
function deleteSel() {
  const ids = selIds.filter(id => byId(id) && !isLock(byId(id)));
  if (!ids.length) return;
  const left = ids.some(id => byId(id).shared && shOthers().some(t => shIn(t.elements, byId(id).shared)));
  elements = elements.filter(e => !ids.includes(e.id));
  commit(); setSel([]); if (left) toast('Usunięto tylko z tej karty – na innych kartach element został');
}
// foreign: kopia z innej karty lub komponent – to samo id jest tu innym elementem
function cloneEls(list, off, foreign) {
  const idMap = {}, gMap = {}, aMap = {};
  const out = list.map(src => {
    const c = JSON.parse(JSON.stringify(src)), n = nextId++;
    idMap[src.id] = 'el_' + n;
    c.id = 'el_' + n; delete c.shared; c.aiId = `${c.type}_${n}`; if (src.aiId) aMap[src.aiId] = c.aiId; c.x += typeof off === 'object' ? off.dx : off; c.y += typeof off === 'object' ? off.dy : off;
    if (c.groupId) c.groupId = gMap[c.groupId] || (gMap[c.groupId] = 'g' + nextId++);   // kopie tworzą własną grupę
    return c;
  });
  out.forEach(c => ['fromId', 'toId'].forEach(k => { if (c[k]) { if (idMap[c[k]]) c[k] = idMap[c[k]]; else delete c[k]; } }));   // połączenia tylko wewnątrz kopiowanego zestawu
  out.forEach(c => visRemap(c, idMap, gMap, aMap, foreign));
  out.forEach(c => { if (c.searchBy && aMap[c.searchBy]) c.searchBy = aMap[c.searchBy]; });   // tabela skopiowana razem ze swoim polem szukania
  out.forEach(c => { if (c.an) { c.an = c.an.filter(a => idMap[a.id]).map(a => ({ ...a, id: idMap[a.id] })); if (!c.an.length) delete c.an; } });   // kotwice punktowe tak samo
  return out;
}
/* ---------- Grupowanie ---------- */
const grp = ids => { const g = new Set(ids.map(i => (byId(i) || {}).groupId).filter(Boolean)); return g.size ? [...new Set([...ids, ...elements.filter(e => g.has(e.groupId)).map(e => e.id)])] : ids; };
function groupSel() {
  const s = selected(); if (s.length < 2) return toast('Zaznacz co najmniej 2 elementy, aby je zgrupować');
  const gid = 'g' + nextId++; s.forEach(e => { e.groupId = gid; }); commit(); refresh(); toast('Zgrupowano ' + s.length + ' elementy (Alt + klik = pojedynczy element)');
}
function ungroupSel() {
  const s = selected().filter(e => e.groupId); if (!s.length) return;
  const g = new Set(s.map(e => e.groupId)); elements.forEach(e => { if (g.has(e.groupId)) delete e.groupId; }); commit(); refresh(); toast('Rozgrupowano');
}
/* ---------- Połączenia (strzałki przypięte do elementów) ---------- */
function newLink(a, b, props = {}) {
  const l = mk('arrow', dg({ stroke:dc(), strokeWidth:Math.max(2, dw()), fromId:a.id, toId:b.id, ...props }));
  elements.push(l); syncLink(l); return l;
}
function connectSel() {
  const s = selected().filter(linkable); if (s.length !== 2) return toast('Zaznacz dokładnie 2 elementy (nie linie), aby połączyć je strzałką');
  const l = newLink(s[0], s[1]); commit(); setSel([l.id]); toast('Połączono – strzałka podąża za elementami');
}
function addChild() {
  const s = selected(); if (s.length !== 1 || !linkable(s[0])) return;
  const p = s[0], n = elements.filter(l => isLine(l) && l.fromId === p.id).length;
  const [c] = cloneEls([p], { dx:p.w + 80, dy:n * (p.h + 24) }); delete c.groupId;
  elements.push(c); newLink(p, c); commit(); setSel([c.id]);
}
// Ctrl przy puszczeniu końca strzałki: zaczep do elementu leżącego pod tym punktem
function attachEnd(l, dir) {
  const E = lineEnds(l), [px, py] = dir === 'p1' ? [E[0], E[1]] : [E[2], E[3]], m = 6;
  const t = [...elements].reverse().find(o => o.id !== l.id && !isHid(o) && linkable(o) && px >= o.x - m && px <= o.x + o.w + m && py >= o.y - m && py <= o.y + o.h + m);
  if (!t) { toast('Pod końcem strzałki nie ma elementu do połączenia'); return false; }
  l[dir === 'p1' ? 'fromId' : 'toId'] = t.id; syncLink(l); toast('Połączono z: ' + layerName(t)); return true;
}
// Inteligentne Ctrl+D: gdy kopię przesunięto, kolejne Ctrl+D powtarzają to samo przesunięcie
let lastDup = null;
function duplicateSel() {
  const src = selected(); if (!src.length) return;
  let off = 16;
  if (lastDup && lastDup.copyIds.length === src.length && lastDup.copyIds.every((id, i) => id === src[i].id)) {
    const o = byId(lastDup.srcIds[0]), c = src[0];
    if (o && (c.x !== o.x || c.y !== o.y)) off = { dx:c.x - o.x, dy:c.y - o.y };
  }
  const copies = cloneEls(src, off);
  lastDup = { srcIds:src.map(s => s.id), copyIds:copies.map(c => c.id) };
  elements.push(...copies); commit(); setSel(copies.map(c => c.id));
}
function alignSel(kind) {
  let els = selected().filter(e => !isLock(e)); if (!els.length) return;
  const to = ui.alignTo || 'sel', key = to === 'first' && els.length > 1 ? byId(selIds[0]) : null;   // „klucz” = pierwszy zaznaczony element: reszta wyrównuje się do niego, on stoi w miejscu
  if (key) els = els.filter(e => e !== key);
  unpin(els, new Set(selIds));
  const ref = key ? { x:key.x, y:key.y, w:key.w, h:key.h } : els.length === 1 && !key || to === 'panel' ? { x:0, y:0, w:panel.width, h:panel.height } : bbox(els);
  els.forEach(e => {
    if (kind === 'left') e.x = ref.x;
    if (kind === 'center') e.x = Math.round(ref.x + (ref.w - e.w) / 2);
    if (kind === 'right') e.x = Math.max(0, ref.x + ref.w - e.w);
    if (kind === 'top') e.y = ref.y;
    if (kind === 'middle') e.y = Math.round(ref.y + (ref.h - e.h) / 2);
    if (kind === 'bottom') e.y = Math.max(0, ref.y + ref.h - e.h);
  });
}
/* ten sam rozmiar: wymiary pierwszego zaznaczonego elementu (which: w | h | wh) */
function sameSize(which) {
  const els = selected().filter(e => !isLock(e) && !isLine(e)); if (els.length < 2) return toast('Zaznacz min. 2 elementy (nie linie)');
  const r = els[0];
  els.slice(1).forEach(e => { if (which !== 'h') e.w = r.w; if (which !== 'w') e.h = r.h; });
}
/* powiel zaznaczone elementy w siatce kolumny × wiersze (odstęp 16 px) */
async function gridDup() {
  const src = selected().filter(e => !isLock(e)); if (!src.length) return;
  const size = v => { const m = /^\s*(\d{1,2})\s*[x×*,; ]\s*(\d{1,2})\s*$/i.exec(v); return m ? [+m[1], +m[2]] : [0, 0]; };
  const v = await askText('Powiel w siatce', 'Liczba kolumn x wierszy', '3x2', { hint:'Wpisz np. 3x2', check:t => { const [c, r] = size(t); return c * r < 2 ? 'Wpisz np. 3x2' : c * r * src.length > 400 ? 'Za dużo kopii (max 400 elementów)' : ''; } }); if (v == null) return;
  const [cols, rows] = size(v);
  const b = bbox(src), gap = 16, all = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!r && !c) continue;
    all.push(...cloneEls(src, { dx:c * (b.w + gap), dy:r * (b.h + gap) }));
  }
  elements.push(...all);
  const w = Math.max(...elements.map(e => e.x + e.w)), h = Math.max(...elements.map(e => e.y + e.h));
  if (w > panel.width) panel.width = clamp(Math.round(w + 16), 1, 3840);
  if (h > panel.height) panel.height = clamp(Math.round(h + 16), 1, 3840);
  commit(); setSel([...src.map(e => e.id), ...all.map(e => e.id)]); toast('Utworzono ' + all.length + ' kopii');
}
function distribute(axis) {
  const els = selected().filter(e => !isLock(e)); if (els.length < 3) return toast('Zaznacz min. 3 elementy'); unpin(els, new Set(selIds));
  if (axis === 'circle') {   // środki elementów na okręgu wpisanym w ramkę zaznaczenia, od góry zgodnie z ruchem wskazówek, w kolejności zaznaczania
    const b = bbox(els), m = Math.max(...els.map(e => Math.max(e.w, e.h))), R = Math.max(20, (Math.min(b.w, b.h) - m) / 2), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    els.sort((a, c) => selIds.indexOf(a.id) - selIds.indexOf(c.id));
    els.forEach((e, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / els.length; e.x = Math.round(cx + R * Math.cos(a) - e.w / 2); e.y = Math.round(cy + R * Math.sin(a) - e.h / 2); });
    return;
  }
  const p = axis === 'h' ? 'x' : 'y', s = axis === 'h' ? 'w' : 'h';
  els.sort((a, b) => a[p] - b[p]);
  const first = els[0], last = els[els.length - 1];
  const total = els.reduce((n, e) => n + e[s], 0);
  const gap = (last[p] + last[s] - first[p] - total) / (els.length - 1);
  let cur = first[p];
  els.forEach(e => { e[p] = Math.round(cur); cur += e[s] + gap; });
}
function zOrder(kind) {
  const ids = selIds, picked = elements.filter(e => ids.includes(e.id)), rest = elements.filter(e => !ids.includes(e.id));
  if (kind === 'front') elements = [...rest, ...picked];
  else if (kind === 'back') elements = [...picked, ...rest];
}

inspector.addEventListener('toggle', e => {
  const s = e.target.dataset?.sec; if (!s) return;
  e.target.open ? ui.open.add(s) : ui.open.delete(s);
}, true);

/* Zakładki panelu właściwości (Właściwości / Treść / Efekty / Animacja / Akcje): wybór zostaje przy zmianie zaznaczenia */
function setInspTab(id, focus) {
  ui.itab = id;
  inspector.querySelectorAll('[data-itab]').forEach(b => { const on = b.dataset.itab === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
  inspector.querySelectorAll('[data-itab-pane]').forEach(p => { p.hidden = p.dataset.itabPane !== id; });
}
inspector.addEventListener('click', e => { const b = e.target.closest('[data-itab]'); if (b) setInspTab(b.dataset.itab); });
inspector.addEventListener('keydown', e => {
  const b = e.target.closest && e.target.closest('[data-itab]'); if (!b) return;
  const ids = [...inspector.querySelectorAll('[data-itab]')].map(x => x.dataset.itab), i = ids.indexOf(b.dataset.itab);
  const n = e.key === 'ArrowRight' ? (i + 1) % ids.length : e.key === 'ArrowLeft' ? (i - 1 + ids.length) % ids.length : e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : -1;
  if (n >= 0) { e.preventDefault(); setInspTab(ids[n], true); }
});

/* Panele boczne: zmiana szerokości (przeciąganie krawędzi, strzałki – Shift = większy krok, Home / End, Enter lub dwuklik = domyślna)
   oraz zwijanie i rozwijanie przyciskiem przy krawędzi. Szerokość i stan zwinięcia są zapamiętywane. */
function panelGrip({ aside, grip, fold, key, def, min, side, name, autoBelow }) {
  const right = side === 'right', maxW = () => Math.max(min, Math.min(720, Math.round(innerWidth * 0.6)));
  let collapsed = false, auto = false;   // auto = panel zwinięty samoczynnie, bo okno jest wąskie (nie zapisujemy tego jako wyboru użytkownika)
  const redraw = () => requestAnimationFrame(() => { if (typeof drawRulers === 'function') drawRulers(); });
  const setW = (w, save) => {
    w = Math.round(Math.min(maxW(), Math.max(min, w)));
    aside.style.width = w + 'px'; aside.style.maxWidth = 'none';
    grip.setAttribute('aria-valuenow', w); grip.setAttribute('aria-valuemin', min); grip.setAttribute('aria-valuemax', maxW());
    if (save) { try { localStorage.setItem(key + 'w', w); } catch {} }
    redraw(); return w;
  };
  const setCollapsed = (c, save) => {
    collapsed = c; aside.style.display = c ? 'none' : ''; grip.style.display = c ? 'none' : '';
    fold.textContent = c === right ? '‹' : '›';   // strzałka wskazuje, dokąd panel się rozwinie / zwinie
    fold.dataset.side = side; fold.classList.toggle('edge', c);   // zwinięty panel: przycisk przy samej krawędzi okna, cały widoczny
    fold.setAttribute('aria-expanded', String(!c));
    fold.setAttribute('aria-label', (c ? 'Rozwiń ' : 'Zwiń ') + name);
    if (save) { try { localStorage.setItem(key + 'c', c ? '1' : '0'); } catch {} }
    redraw();
  };
  let saved = def; try { saved = +localStorage.getItem(key + 'w') || def; } catch {}
  setW(saved, false);
  let was = false; try { was = localStorage.getItem(key + 'c') === '1'; } catch {}
  setCollapsed(was, false);
  // ręczna zmiana (przycisk lub skrót) zawsze wygrywa z automatem – panel rozwinięty w wąskim oknie zostaje rozwinięty
  const toggle = () => { auto = false; setCollapsed(!collapsed, true); };
  fold.addEventListener('click', toggle);
  // wąskie okno: panel zwija się sam, a po poszerzeniu wraca, jeśli to automat go zwinął
  const fit = () => {
    if (!autoBelow) return;
    if (innerWidth < autoBelow && !collapsed) { auto = true; setCollapsed(true, false); }
    else if (innerWidth >= autoBelow && auto && collapsed) { auto = false; setCollapsed(false, false); }
  };
  fit();
  grip.addEventListener('pointerdown', e => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId); grip.classList.add('drag');
    const x0 = e.clientX, w0 = aside.getBoundingClientRect().width;
    const mv = ev => setW(w0 + (right ? x0 - ev.clientX : ev.clientX - x0), false);   // prawy panel poszerza ruch w lewo, lewy – w prawo
    const up = () => { grip.classList.remove('drag'); grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); setW(aside.getBoundingClientRect().width, true); };
    grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  grip.addEventListener('dblclick', () => setW(def, true));
  grip.addEventListener('keydown', e => {
    const step = e.shiftKey ? 40 : 10, w = aside.getBoundingClientRect().width, grow = e.key === (right ? 'ArrowLeft' : 'ArrowRight'), shrink = e.key === (right ? 'ArrowRight' : 'ArrowLeft');
    const n = grow ? w + step : shrink ? w - step : e.key === 'Home' ? min : e.key === 'End' ? maxW() : e.key === 'Enter' ? def : null;
    if (n !== null) { e.preventDefault(); setW(n, true); }
  });
  addEventListener('resize', () => { fit(); if (!collapsed) setW(aside.getBoundingClientRect().width, false); });   // okno zwęża się → panel nie może zjeść płótna
  return { toggle, isCollapsed: () => collapsed, set: c => { auto = false; if (c !== collapsed) setCollapsed(c, true); } };
}
// lewy panel zwija się poniżej 1000 px szerokości okna, prawy poniżej 760 px (do edycji potrzebny jest dłużej)
// oba panele naraz (tryb skupienia): zwija, gdy choć jeden jest widoczny
function panelBoth() { const hide = !(panelCtl.left.isCollapsed() && panelCtl.right.isCollapsed()); panelCtl.left.set(hide); panelCtl.right.set(hide); }
const panelCtl = {
  right: panelGrip({ aside: inspector, grip: $('#insp-grip'), fold: $('#insp-fold'), key: 'panelbuilder_insp', def: 336, min: 280, side: 'right', name: 'prawy panel', autoBelow: 760 }),
  left: panelGrip({ aside: $('#left'), grip: $('#left-grip'), fold: $('#left-fold'), key: 'panelbuilder_left', def: 240, min: 200, side: 'left', name: 'lewy panel', autoBelow: 1000 })
};
