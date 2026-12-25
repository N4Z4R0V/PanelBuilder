'use strict';
/* =====================================================================
   IMPORT PDF JAKO PODKŁAD: każda strona PDF zamienia się w zablokowany, wektorowy obraz tła (karta o rozmiarze strony, 96 DPI; pdf-vector.js),
   nad którym rysujesz narzędziami z paska; zapis PDF / PNG zachowuje podkład razem z dodatkami.
   PDF.js (lib/pdfjs, Apache 2.0) ładuje się dopiero przy pierwszym imporcie; działa też z file:// (worker w głównym wątku).
   ===================================================================== */
const PDFJS_DIR = 'lib/pdfjs/', PDF_MAX_PAGES = 20, PDF_MAX_PX = 3840, PDF_QUALITY = 4;   // 4 = podkład w poczwórnej rozdzielczości (384 DPI; A3 ≈ 6350 × 4490 px) – linie rysunku zostają ostre także po zapisie PDF
let pdfLibPromise = null;
function loadScriptOnce(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Nie wczytano ' + src)); document.head.appendChild(s); });
}
function loadPdfJs() {
  if (!pdfLibPromise) pdfLibPromise = (async () => {
    await loadScriptOnce(PDFJS_DIR + 'pdf.min.js');
    if (location.protocol === 'file:') await loadScriptOnce(PDFJS_DIR + 'pdf.worker.min.js');   // z file:// nie da się uruchomić Workera – PDF.js użyje wtedy tej kopii w głównym wątku
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_DIR + 'pdf.worker.min.js';
    return window.pdfjsLib;
  })().catch(err => { pdfLibPromise = null; throw err; });
  return pdfLibPromise;
}
/* ---------- PDF DO EDYCJI: teksty strony stają się polami tekstowymi, a reszta (obrazy, linie, tła) zostaje podkładem ----------
   Położenie i treść daje getTextContent, ale kolor i to, czy napis w ogóle widać, wiadomo dopiero przy rysowaniu. Dlatego litery przechwytujemy na płótnie:
   litera leżąca w znanym napisie oddaje mu kolor i nie jest rysowana. Czego nie da się dopasować (np. gradient, pole formularza), zostaje na obrazie,
   a napis bez narysowanych liter (ukryta warstwa skanu) nie powstaje – więc nic nie ginie i nic się nie dubluje. */
const PDF_FONT_ALIAS = { liberationsans:'Arial', arimo:'Arial', nimbussan:'Arial', liberationserif:'Times New Roman', tinos:'Times New Roman', times:'Times New Roman', nimbusrom:'Times New Roman', cambria:'Georgia', carlito:'Calibri', liberationmono:'Courier New', courier:'Courier New', consolas:'Courier New', palatino:'Palatino Linotype' };
function pdfFont(name, generic) {
  const n = String(name || '').replace(/^[A-Z]{6}\+/, ''), k = n.toLowerCase().replace(/[^a-z]/g, '');
  const hit = FONTS.filter(f => k.startsWith(f.toLowerCase().replace(/[^a-z]/g, ''))).sort((a, b) => b.length - a.length)[0], al = Object.keys(PDF_FONT_ALIAS).find(a => k.startsWith(a));
  const style = k.replace(/^[a-z]*?(?=(semi|demi|extra|ultra)?(bold|black|heavy|light|thin|italic|oblique))/, '');
  return {
    family:hit || (al && PDF_FONT_ALIAS[al]) || (/mono/.test(generic) ? 'Courier New' : generic === 'serif' ? 'Times New Roman' : 'Arial'),
    weight:/(semi|demi)bold/.test(style) ? '600' : /bold|black|heavy/.test(style) ? '700' : /light|thin/.test(style) ? '300' : '400',
    italic:/italic|oblique/.test(style)
  };
}
const pdfMeasure = (() => {
  let ctx; return (s, r) => {
    ctx = ctx || document.createElement('canvas').getContext('2d');
    ctx.font = `${r.italic ? 'italic ' : ''}${r.weight} ${r.fs}px '${r.family}',system-ui,sans-serif`; return ctx.measureText(s);
  };
})();
/* kroje używane na stronie; PDF.js zna je dopiero po wczytaniu listy rysowania */
async function pdfFonts(page, rec) {
  const { fnArray, argsArray } = await page.getOperatorList(), S = window.pdfjsLib.OPS.setFont, ids = new Set(); fnArray.forEach((f, i) => { if (f === S) ids.add(argsArray[i][0]); });
  await Promise.all([...ids].map(id => Promise.race([new Promise(res => page.commonObjs.get(id, f => rec.font(f).then(res))), new Promise(res => setTimeout(res, 3000))])));
}
/* napisy strony w układzie obróconym razem z tekstem: u – wzdłuż linii, v – w dół (dla zwykłego tekstu u = x, v = linia bazowa) */
async function pdfTextItems(page, view) {
  const tc = await page.getTextContent(); if (!tc.items.some(i => i.str && i.str.trim())) return [];
  await page.getOperatorList();   // dopiero wtedy PDF.js zna kroje strony (nazwa, pogrubienie)
  const fonts = {};
  await Promise.all(Object.keys(tc.styles).map(id => Promise.race([new Promise(res => page.commonObjs.get(id, f => { fonts[id] = f; res(); })), new Promise(res => setTimeout(res, 3000))])));
  const U = window.pdfjsLib.Util, out = [];
  tc.items.forEach(it => {
    const s = (it.str || '').normalize('NFC'), f = fonts[it.fontName], st = tc.styles[it.fontName] || {};
    if (!s.trim() || !f || f.isType3Font || st.vertical || it.dir === 'rtl' || /[\u0000-\u0008\ue000-\uf8ff\ufffd]/.test(s)) return;   // rysowane znaki i litery bez odpowiednika w Unicode zostają na obrazie
    const m = U.transform(view.transform, it.transform), fs = Math.hypot(m[2], m[3]), a = Math.atan2(m[1], m[0]), c = Math.cos(a), n = Math.sin(a), w = it.width * view.scale;
    if (!(fs >= 2) || !(w > 0) || m[0] * m[3] - m[1] * m[2] > 0) return;   // odbicie lustrzane: takiego tekstu nie ma w programie
    const u = m[4] * c + m[5] * n, v = m[5] * c - m[4] * n;
    if (out.some(o => o.s === s && Math.abs(o.u - u) < fs * .15 && Math.abs(o.v - v) < fs * .15 && Math.abs(o.a - a) < .02)) return;   // napis narysowany dwa razy (udawane pogrubienie, cień)
    out.push({ s, u, v, w, a, c, n, fs:Math.round(fs * 10) / 10, ...pdfFont(f.name, st.fontFamily), font:f, ink:[] });
  });
  return out;
}
/* płótno, które oddaje litery napisom zamiast je rysować; q = pikseli płótna na piksel karty */
function pdfInkHook(items, q, rec) {
  let last = null;
  const take = (ctx, x, y) => {
    if (typeof ctx.fillStyle !== 'string') return false;
    let p = ctx.getTransform().transformPoint(new DOMPoint(x, y)); if (ctx.pbBack) p = ctx.pbBack.transformPoint(p);
    const X = p.x / q, Y = p.y / q; let best = null, bd = 1e9;
    items.forEach(i => { const u = X * i.c + Y * i.n - i.u, d = Math.abs(Y * i.c - X * i.n - i.v); if (d < i.fs * .3 && u > -i.fs * .12 && u < i.w + i.fs * .05 && d + Math.max(0, u - i.w + .1) < bd) { best = i; bd = d + Math.max(0, u - i.w + .1); } });
    if (!best) return false;
    best.ink.push({ u:X * best.c + Y * best.n, col:toHex(ctx.fillStyle) || '#000000', op:ctx.globalAlpha }); last = [ctx, p.x, p.y]; return true;
  };
  const wrap = ctx => {
    const fill = ctx.fillText, stroke = ctx.strokeText;
    ctx.fillText = function (s, x, y) { if (!take(ctx, x, y)) fill.apply(ctx, arguments); };
    ctx.strokeText = function (s, x, y) { const p = ctx.getTransform().transformPoint(new DOMPoint(x, y)); if (!last || last[0] !== ctx || Math.hypot(p.x - last[1], p.y - last[2]) > 1) stroke.apply(ctx, arguments); };   // obrys litery, której wypełnienie już zabraliśmy
    return ctx;
  };
  // grupa przezroczystości ma własne, przesunięte płótno: jego pierwsze przesunięcie mówi, jak wrócić do współrzędnych strony
  const group = ctx => {
    const tr = ctx.translate; ctx.translate = function (x, y) { tr.call(ctx, x, y); if (ctx.pbNew) { ctx.pbNew = false; ctx.pbBack = ctx.getTransform().inverse(); } };
    ['save', 'transform', 'setTransform'].forEach(k => { const f = ctx[k]; ctx[k] = function () { ctx.pbNew = false; return f.apply(ctx, arguments); }; });
    return wrap(ctx);
  };
  items.forEach(({ font }) => {   // litery rysowane jako ścieżki (kroje, których przeglądarka nie przyjęła)
    if (font.pbTake) { font.pbTake.fn = take; return; }
    const get = font.getPathGenerator, box = font.pbTake = { fn:take };
    font.getPathGenerator = function (objs, ch) { const draw = get.call(font, objs, ch); return (ctx, size) => { if (!box.fn(ctx, 0, 0)) draw(ctx, size); }; };
  });
  return { wrap, factory:{
    create(w, h) { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const context = group(rec.record(canvas.getContext('2d'))); context.pbNew = true; return { canvas, context }; },
    reset(o, w, h) { o.canvas.width = w; o.canvas.height = h; o.canvas.pvRec.init(); o.context.pbNew = true; o.context.pbBack = null; },
    destroy(o) { o.canvas.width = o.canvas.height = 0; o.canvas = o.context = null; }
  } };
}
/* kolor zmienia się w środku napisu (np. link): cięcie na granicy słowa najbliższej miejscu zmiany */
function pdfRuns(it) {
  const ink = it.ink.slice().sort((a, b) => a.u - b.u), base = { family:it.family, weight:it.weight, italic:it.italic, fs:it.fs }, runs = [];
  const total = pdfMeasure(it.s, base).width || 1, stops = [0]; for (let i = 1; i < it.s.length; i++) if (it.s[i - 1] === ' ' && it.s[i] !== ' ') stops.push(i);
  let from = 0, col = ink[0].col;
  ink.forEach(k => {
    if (k.col === col) return;
    const at = (k.u - it.u) / it.w * total, cut = stops.reduce((b, i) => Math.abs(pdfMeasure(it.s.slice(0, i), base).width - at) < Math.abs(pdfMeasure(it.s.slice(0, b), base).width - at) ? i : b, 0);
    if (cut > from) { runs.push({ ...base, s:it.s.slice(from, cut), col }); from = cut; }
    col = k.col;
  });
  runs.push({ ...base, s:it.s.slice(from), col }); return runs;
}
/* rozstrzelone litery: PDF.js bierze większy odstęp za spację („UMIE JĘTNOŚCI”), a prawdziwe miejsca liter znamy z rysowania */
function pdfSpaces(it) {
  const ch = [...it.s].filter(c => c !== ' '), ink = it.ink.slice().sort((a, b) => a.u - b.u); if (!it.s.trim().includes(' ') || ch.length !== ink.length) return;
  const gap = ch.map((c, i) => i ? ink[i].u - ink[i - 1].u - pdfMeasure(ch[i - 1], it).width : 0), mid = gap.slice(1).sort((a, b) => a - b)[Math.floor((gap.length - 1) / 2)];
  if (!(mid > it.fs * .04)) return;
  let k = -1, out = ''; [...it.s].forEach(c => { if (c !== ' ') { k++; if (out.endsWith(' ') && k > 0 && gap[k] - mid < it.fs * .15) out = out.slice(0, -1); } out += c; });
  it.s = out;
}
const pdfLineText = l => l.runs.map(r => r.s).join('');
/* napisy → linie → akapity → elementy „Tekst” */
function pdfTextEls(items) {
  const lines = [], blocks = [];
  items.filter(i => i.ink.length).forEach(i => {
    pdfSpaces(i);
    const l = lines[lines.length - 1], gap = l ? i.u - l.u - l.w : 0;
    if (l && Math.abs(l.a - i.a) < .02 && Math.abs(l.v - i.v) < i.fs * .15 && Math.abs(l.fs - i.fs) < i.fs * .15 && l.family === i.family && gap > -i.fs * .3 && gap < i.fs) {   // większa przerwa = osobna kolumna
      const long = i.s.length > l.last.s.length ? i : l.last, track = Math.max(0, (long.w - pdfMeasure(long.s, long).width) / long.s.length);   // przy rozstrzelonych literach zwykły odstęp nie jest spacją
      const runs = pdfRuns(i); if (gap - track > i.fs * .15 && !/\s$/.test(pdfLineText(l)) && !/^\s/.test(i.s)) l.runs[l.runs.length - 1].s += ' ';
      l.runs.push(...runs); l.w = i.u + i.w - l.u; l.last = i;
    } else lines.push({ u:i.u, v:i.v, w:i.w, a:i.a, c:i.c, n:i.n, fs:i.fs, family:i.family, op:i.ink[0].op, last:i, runs:pdfRuns(i) });
  });
  lines.forEach(l => {
    const by = {}; l.runs.forEach(r => { const k = [r.weight, r.italic, r.col].join(); by[k] = (by[k] || 0) + r.s.length; });
    l.key = Object.keys(by).sort((a, b) => by[b] - by[a])[0];   // przeważający wygląd linii
    const b = blocks[blocks.length - 1], p = b && b.lines[b.lines.length - 1], step = p ? l.v - p.v : 0, tol = l.fs * .3;
    const al = b ? b.al.filter(k => Math.abs(k === 'left' ? l.u - p.u : k === 'right' ? l.u + l.w - p.u - p.w : l.u + l.w / 2 - p.u - p.w / 2) < tol) : [];
    if (b && Math.abs(p.a - l.a) < .02 && Math.abs(p.fs - l.fs) < .3 && p.family === l.family && p.key === l.key && p.op === l.op && al.length && step > l.fs * .8 && step < l.fs * 1.9 && (!b.step || Math.abs(b.step - step) < l.fs * .1)) { b.lines.push(l); b.al = al; b.step = b.step || step; }
    else blocks.push({ lines:[l], al:['left', 'center', 'right'], step:0 });
  });
  return blocks.map(b => {
    const L = b.lines, f = L[0], n = L.length, fs = f.fs, al = b.al[0], [weight, it, col] = f.key.split(','), italic = it === 'true', box = { fs, family:f.family, weight, italic };
    L[0].runs[0].s = L[0].runs[0].s.trimStart(); L.forEach(l => { const r = l.runs[l.runs.length - 1]; r.s = r.s.trimEnd(); });
    const own = l => l.runs.reduce((s, r) => s + pdfMeasure(r.s, r).width, 0), chars = L.reduce((s, l) => s + pdfLineText(l).length, 0);
    // krój w programie bywa inny niż w pliku: odstęp liter wyrównuje szerokość linii
    let ls = Math.round(clamp(L.reduce((s, l) => s + l.w - own(l), 0) / Math.max(1, chars), -fs * .06, fs * .4) * 100) / 100; if (Math.abs(ls) < fs * .004) ls = 0;
    const W = Math.max(...L.map(l => Math.max(l.w, own(l) + ls * pdfLineText(l).length))), real = Math.max(...L.map(l => l.w));
    const pitch = n > 1 ? (L[n - 1].v - f.v) / (n - 1) : fs * 1.2, lh = Math.round(pitch / fs * 100), H = lh * fs / 100, m = pdfMeasure('x', box), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    // linia zawinięta (następne słowo już się nie mieściło) łączy się spacją, żeby akapit układał się od nowa po zmianie tekstu; krótka i pozycja listy (wielka litera bez kropki przed nią) zostaje z podziałem
    const seps = L.map((l, i) => { if (i === n - 1) return ''; const s = pdfLineText(l), w = pdfLineText(L[i + 1]).split(' ')[0]; return !/[-\u2010\u00ad]$/.test(s) && (/[.!?:;,]$/.test(s) || !/^[\p{Lu}\u2022\u25cf\u2013-]/u.test(w)) && l.w + pdfMeasure(' ' + w, box).width > real * .995 ? ' ' : '\n'; });
    const rich = L.some(l => l.runs.some(r => r.s.trim() && [r.weight, r.italic, r.col].join() !== f.key));
    const html = r => { let s = esc(r.s); const st = []; if (r.col !== col) st.push('color:' + r.col); if (r.weight !== weight) st.push('font-weight:' + r.weight); if (r.italic !== italic) st.push('font-style:' + (r.italic ? 'italic' : 'normal')); return st.length && r.s.trim() ? `<span style="${st.join(';')}">${s}</span>` : s; };
    const label = L.map((l, i) => rich ? l.runs.map(html).join('') + (seps[i] === '\n' ? '<br>' : seps[i]) : pdfLineText(l) + seps[i]).join('');
    const w = Math.ceil(W) + 14, h = Math.ceil(H * n) + 4, left = Math.min(...L.map(l => l.u)), right = Math.max(...L.map(l => l.u + l.w));
    const u = al === 'left' ? left - 6 : al === 'right' ? right + 6 - w : (left + right) / 2 - w / 2, v = f.v - (H - asc - desc) / 2 - asc - 2, cu = u + w / 2, cv = v + h / 2;
    const e = mk('text', { label, x:Math.round(cu * f.c - cv * f.n - w / 2), y:Math.round(cu * f.n + cv * f.c - h / 2), w, h, fontFamily:f.family, fontSize:fs, fontWeight:weight, italic, textColor:col, textAlign:al, lineHeight:lh, letterSpacing:ls, rot:Math.round(f.a * 1800 / Math.PI) / 10 });
    if (rich) e.rich = true; if (f.op < 1) e.opacity = Math.max(1, Math.round(f.op * 100));
    return e;
  });
}
const pdfBlank = ctx => { const d = new Uint32Array(ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data.buffer); return d.every(p => p === 0xffffffff); };
/* „1, 3, 5-8” → numery stron w podanej kolejności, bez powtórek; „5-” = do końca */
function pdfPages(text, total) {
  const list = [], bad = err => ({ list:[], err }), parts = String(text).replace(/\s*[-\u2013\u2014]\s*/g, '-').split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) return bad('Wpisz numery stron, np. 1, 3, 5-8');
  for (const p of parts) {
    const m = /^(\d+)(-(\d*))?$/.exec(p); if (!m) return bad('Wpisz numery stron, np. 1, 3, 5-8');
    const a = +m[1], b = !m[2] ? a : m[3] ? +m[3] : total; if (a < 1 || b < 1 || a > total || b > total) return bad(`Ten plik ma strony od 1 do ${total}`);
    for (let i = a; ; i += a <= b ? 1 : -1) { if (!list.includes(i)) list.push(i); if (i === b) break; }
  }
  return list.length > PDF_MAX_PAGES ? bad(`Wybrano stron: ${list.length}. Naraz można wczytać najwyżej ${PDF_MAX_PAGES}`) : { list, err:'' };
}
/* okno z jednym polem (strony albo hasło); zwraca wpisaną wartość, a po anulowaniu null. check(wartość) = [czy można wczytać, komunikat] */
function pdfAsk({ title, name, label, value = '', type = 'text', check }) {
  return new Promise(res => {
    const back = document.activeElement, m = document.createElement('div'); m.id = 'pdf-modal'; m.className = 'fixed inset-0 z-[190] flex items-center justify-center bg-black/60 p-4';
    m.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${title}" class="w-[420px] max-w-full rounded-xl border border-ink-600 bg-ink-900 p-4 shadow-2xl">
      <div class="mb-1 flex items-center justify-between"><h2 class="text-sm font-bold text-ink-50">${title}</h2><button type="button" class="ib" data-pdfx title="Zamknij (Esc)" aria-label="Zamknij">${ic('x', 'w-4 h-4')}</button></div>
      <p class="mb-3 truncate text-xs text-ink-400" data-no-i18n>${esc(name)}</p>
      <label class="fld"><span class="lbl">${label}</span><input class="field" id="pdf-ask" type="${type}" autocomplete="off" spellcheck="false" aria-describedby="pdf-ask-info"></label>
      <p id="pdf-ask-info" role="status" class="mt-1.5 min-h-[1.25rem] text-[11px] text-ink-400"></p>
      <div class="mt-3 flex justify-end gap-2"><button type="button" class="btn" data-pdfx>Anuluj</button><button type="button" class="btn btn-on" id="pdf-ask-ok">Wczytaj</button></div></div>`;
    const q = s => m.querySelector(s), inp = q('#pdf-ask'), ok = q('#pdf-ask-ok'); inp.value = value;
    const show = () => { const [can, info, bad] = check(inp.value); ok.disabled = !can; ok.classList.toggle('opacity-50', !can); q('#pdf-ask-info').textContent = info; q('#pdf-ask-info').classList.toggle('text-red-400', !!bad); };
    const close = v => { m.remove(); if (back && back.isConnected) back.focus({ preventScroll:true }); res(v); };
    m.addEventListener('input', show);
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-pdfx]')) close(null); else if (e.target.closest('#pdf-ask-ok')) close(inp.value); });
    m.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(null); }
      else if (e.key === 'Enter' && !e.isComposing && e.target === inp) { e.preventDefault(); if (!ok.disabled) close(inp.value); }
      else if (e.key === 'Tab') { const l = [...m.querySelectorAll('button, input')].filter(n => !n.disabled), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
      e.stopPropagation();   // litery i Delete nie mogą trafić do płótna
    });
    document.body.appendChild(m); show(); inp.focus(); inp.select();
  });
}
/* edit = teksty jako pola do edycji (menu „PDF do edycji”); bez tego cała strona jest podkładem */
async function importPdfFile(file, edit) {
  if (!file || $('#pdf-modal')) return;   // drugi plik upuszczony pod otwartym oknem
  toast('Wczytuję PDF…');
  let task, doc, stop = false, hook = null, rec = null, texts = 0, flat = 0;   // hook: przechwytywanie liter bieżącej strony, używane też przez płótna pomocnicze PDF.js
  try {
    const lib = await loadPdfJs();
    task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported:false, disableFontFace:true, useSystemFonts:true,   // disableFontFace: litery przychodzą jako ścieżki, więc wchodzą do SVG
      canvasFactory:{ create:(w, h) => hook.factory.create(w, h), reset:(o, w, h) => hook.factory.reset(o, w, h), destroy:o => hook.factory.destroy(o) } });
    let wrong = false;   // PDF.js pyta ponownie, dopóki hasło nie pasuje; samego hasła nigdzie nie zapisujemy
    task.onPassword = async send => {
      const pass = await pdfAsk({ title:'Plik PDF jest zabezpieczony hasłem', name:file.name, label:'Hasło', type:'password', check:v => [!!v, wrong && !v ? 'Hasło jest nieprawidłowe. Spróbuj ponownie' : '', wrong && !v] });
      wrong = true; stop = pass === null; send(stop ? new Error('anulowano') : pass);
    };
    doc = await task.promise;
    const N = doc.numPages, base = (file.name || 'rysunek').replace(/\.pdf$/i, '');
    let list = [1];
    if (N > 1) {
      const v = await pdfAsk({ title:'Które strony wczytać?', name:file.name, label:'Strony', value:'1-' + Math.min(N, PDF_MAX_PAGES), check:t => { const r = pdfPages(t, N); return [!r.err, r.err || `Wybrano stron: ${r.list.length} z ${N}`, r.err]; } });
      if (v === null) { stop = true; return; }
      list = pdfPages(v, N).list; toast('Wczytuję PDF…');
    }
    for (const [i, no] of list.entries()) {
      const page = await doc.getPage(no), v1 = page.getViewport({ scale: 96 / 72 });   // 96 DPI: A3 = 1587 × 1123 px, jak w szablonach rysunku
      const k = Math.min(1, PDF_MAX_PX / Math.max(v1.width, v1.height)), W = Math.round(v1.width * k), H = Math.round(v1.height * k);
      const vp = page.getViewport({ scale: 96 / 72 * k * PDF_QUALITY }), c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
      const items = edit ? await pdfTextItems(page, page.getViewport({ scale: 96 / 72 * k })) : [];
      rec = pdfRecorder(); await pdfFonts(page, rec);
      hook = pdfInkHook(items, PDF_QUALITY, rec); hook.wrap(rec.record(ctx));
      rec.start(); try { await page.render({ canvasContext: ctx, viewport: vp }).promise; } finally { rec.stop(); }
      const under = edit && pdfBlank(ctx) && items.some(t => t.ink.length) ? null : c;   // strona z samym tekstem nie potrzebuje podkładu
      let url = under && await rec.svg(c); if (under && !url) { flat++; url = c.toDataURL('image/png'); } if (under && url.length > 40e6) url = c.toDataURL('image/jpeg', .97);   // PNG bez strat; JPEG tylko dla ogromnych, fotograficznych stron
      if (i || elements.length) newTab();   // każda strona = osobna karta; pierwsza trafia do pustej bieżącej karty
      panel.title = N > 1 ? `${base} (${no}/${N})` : base; panel.bgColor = '#ffffff';
      if (under) placeImage(url, c.width, c.height, base, null, null, { w:W, h:H }); else { panel.width = W; panel.height = H; }
      if (edit) { const list = pdfTextEls(items); texts += list.length; elements.push(...list); commit(); setSel([]); refresh(); fitZoom(); }
      page.cleanup();
    }
    if (edit) toast(!texts ? 'W tym PDF nie ma tekstu do edycji (np. skan) – strony są podkładem' : `Pola tekstowe z PDF: ${texts}. Krój pisma może się różnić od oryginału`);
    else toast(flat ? `Strony wczytane jako obraz, bo nie da się ich wiernie zapisać wektorowo: ${flat}` : 'PDF jest zablokowanym podkładem – rysuj nad nim, a zapis PDF zachowa go razem z dodatkami');
  } catch (err) {
    if (stop) return;   // rezygnacja w oknie hasła to nie błąd
    console.error(err); toast('Nie udało się wczytać PDF (plik uszkodzony albo brak lib/pdfjs)');
  } finally { if (task) task.destroy(); }
}
let pdfEdit = false;
const openPdf = edit => { pdfEdit = edit; $('#pdf-loader').click(); };
$('#pdf-loader').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; importPdfFile(f, pdfEdit); });
