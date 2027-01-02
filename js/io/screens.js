'use strict';
/* =====================================================================
   PLANSZA EKRANÓW: wszystkie karty projektu obok siebie na jednym obrazie (PNG, SVG albo PDF), z nazwami i strzałkami przejść.
   Strzałki nie zasłaniają ekranów: biegną tylko odstępami między nimi. Każda ma w odstępie własny tor, więc odstęp rośnie z liczbą strzałek.
   ===================================================================== */
const BD_BG = { light:'#f1f5f9', white:'#ffffff', dark:'#0f172a', none:'' };
const BD_COL = ['#4f46e5', '#db2777', '#0d9488', '#d97706', '#2563eb', '#9333ea', '#dc2626', '#65a30d'];   // każdy ekran ma swój kolor numeru i strzałek, które z niego wychodzą
let bdOpt = { fmt:'png', cols:'0', arrows:'main', bg:'light', title:'', names:true, frame:true, long:false };
/* ekran do narysowania: sam pierwszy widok albo cała przewijana treść. use(fn) podmienia stan programu tylko na czas synchronicznego fn */
function bdCard(t, o) {
  const run = p => fn => { const k = { panel, elements }; panel = p; elements = t.elements; try { return fn(); } finally { panel = k.panel; elements = k.elements; } };
  const long = o.long || !run(t.panel)(phScr), H = run(t.panel)(phH), list = run(t.panel)(() => long ? visibleEls() : phShot(visibleEls()));
  const p = { ...t.panel, height:long ? t.panel.height : H, screenH:0, frameImg:o.frame }, use = run(p), pad = use(() => phImg() ? phDev().pad : 0);
  const stuck = run({ ...t.panel, screenH:t.panel.height - 1 })(() => phStuck(t.elements));   // ekran bez przewijania też może mieć oznaczone dolne menu
  return { id:t.id, name:p.title || 'Bez nazwy', use, list, pad, w:p.width + 2 * pad, h:p.height + 2 * pad,
    go:use(() => t.elements.filter(e => !isOut(e) && goIs(e))).map(e => ({ to:e.goTo || 'next', y:pad + e.y + e.h / 2 - (!long && stuck.get(e) === 'b' ? t.panel.height - H : 0), menu:stuck.get(e) === 'b' })) };
}
/* pary ekranów połączone przejściem: jedna strzałka na parę; mode = 'main' pomija powroty i przejścia, które są tylko w dolnym menu */
function bdLinks(cards, mode) {
  const out = []; if (mode === 'none') return out;
  cards.forEach((c, a) => c.go.filter(g => mode === 'all' || (!g.menu && g.to !== 'prev')).forEach(g => {
    const i = tabs.findIndex(t => t.id === c.id), id = g.to === 'next' ? (tabs[i + 1] || {}).id : g.to === 'prev' ? (tabs[i - 1] || {}).id : g.to, b = cards.findIndex(x => x.id === id);
    if (b >= 0 && b !== a && !out.some(l => l.a === a && l.b === b)) out.push({ a, b, y:g.y });
  }));
  return out;
}
/* rozmieszczenie: cols = 0 dobiera liczbę ekranów w rzędzie tak, żeby plansza była zbliżona do ekranu monitora */
function bdPlan(cards, o) {
  const n = cards.length, u = clamp([...cards].map(c => c.w).sort((a, b) => a - b)[n >> 1] / 417, 1, 4), auto = !+o.cols;
  const make = cols => {
    const rows = Math.ceil(n / cols), at = i => [Math.floor(i / cols), i % cols], links = bdLinks(cards, o.arrows), V = Array(cols + 1).fill(0), H = Array(rows).fill(0);
    links.forEach(l => {
      const [r1, c1] = at(l.a), [r2, c2] = at(l.b), right = c2 >= c1;
      l.v1 = right ? c1 + 1 : c1; l.v2 = c2 > c1 ? c2 : c2 + 1; l.out = right ? 1 : 0; l.inn = c2 > c1 ? 0 : 1;   // strona ekranu: 0 = lewa, 1 = prawa
      l.near = r1 === r2 && Math.abs(c1 - c2) === 1; l.n1 = V[l.v1]++;
      if (l.v1 !== l.v2) { l.ch = r2 > r1 ? r2 - 1 : r2; l.nh = H[l.ch]++; l.n2 = V[l.v2]++; }
    });
    const lane = 15 * u, gap = V.map((k, i) => Math.max((i && i < cols ? 60 : 56) * u, (k + 1) * lane)), chan = H.map(k => Math.max(56 * u, (k + 1) * lane)), head = o.names ? 46 * u : 0, top = 56 * u + (String(o.title).trim() ? 66 * u : 0);
    const cw = [...Array(cols).keys()].map(c => Math.max(...cards.filter((_, i) => at(i)[1] === c).map(k => k.w))), rh = [...Array(rows).keys()].map(r => Math.max(...cards.filter((_, i) => at(i)[0] === r).map(k => k.h)));
    const gx = [], x = [], y = [], cy = []; let X = 0, Y = top;
    for (let c = 0; c <= cols; c++) { gx.push(X); X += gap[c]; if (c < cols) { x.push(X); X += cw[c]; } }
    for (let r = 0; r < rows; r++) { Y += head; y.push(Y); Y += rh[r]; cy.push(Y); Y += chan[r]; }
    const pos = cards.map((k, i) => { const [r, c] = at(i); return { x:x[c] + (cw[c] - k.w) / 2, y:y[r], w:k.w, h:k.h }; });
    return { cols, rows, u, W:Math.ceil(X), H:Math.ceil(Y), pos, links, vx:(v, i) => gx[v] + (i + 1) * gap[v] / (V[v] + 1), hy:(r, i) => cy[r] + (i + 1) * chan[r] / (H[r] + 1) };
  };
  if (!auto) return make(Math.min(+o.cols, n));
  return [...Array(n).keys()].map(i => make(i + 1)).filter(p => p.cols * p.rows - n < p.cols).sort((a, b) => Math.abs(Math.log(a.W / a.H / 1.6)) - Math.abs(Math.log(b.W / b.H / 1.6)))[0];
}
/* przebieg strzałek: punkty łamanej; końce na tym samym boku ekranu nie zachodzą na siebie */
function bdRoute(p, cards) {
  const used = {}, gap = 20 * p.u;
  const free = (i, side, y) => {
    const q = p.pos[i], m = Math.min(q.h / 3, 48 * p.u), lo = q.y + m, hi = q.y + q.h - m, l = used[i + '/' + side] = used[i + '/' + side] || []; y = clamp(y, lo, hi); let best = y;
    for (let k = 0; k < 60; k++) { const t = y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * gap; if (t >= lo && t <= hi && l.every(v => Math.abs(v - t) >= gap * .95)) { best = t; break; } }
    l.push(best); return best;
  };
  // najpierw sąsiedzi: ich strzałki mają szansę być zupełnie proste
  return [...p.links].sort((a, b) => b.near - a.near).map(l => {
    const A = p.pos[l.a], B = p.pos[l.b], y1 = free(l.a, l.out, A.y + l.y), y2 = free(l.b, l.inn, l.near ? y1 : B.y + B.h * .22), x1 = l.out ? A.x + A.w : A.x, x2 = l.inn ? B.x + B.w : B.x, a = p.vx(l.v1, l.n1);
    const pts = l.v1 === l.v2 ? [[x1, y1], [a, y1], [a, y2], [x2, y2]] : [[x1, y1], [a, y1], [a, p.hy(l.ch, l.nh)], [p.vx(l.v2, l.n2), p.hy(l.ch, l.nh)], [p.vx(l.v2, l.n2), y2], [x2, y2]];
    return { ...l, pts:pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > .5), dir:l.inn ? -1 : 1 };
  });
}
const bdF = v => +v.toFixed(1);
function bdPath(pts, r) {
  let d = `M${bdF(pts[0][0])} ${bdF(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, l1 / 2, l2 / 2), to = (q, l) => bdF(b[0] + (q[0] - b[0]) * k / l) + ' ' + bdF(b[1] + (q[1] - b[1]) * k / l);
    d += `L${to(a, l1)}Q${bdF(b[0])} ${bdF(b[1])} ${to(c, l2)}`;
  }
  const e = pts[pts.length - 1]; return d + `L${bdF(e[0])} ${bdF(e[1])}`;
}
let bdCtx = null;
const bdFit = (s, w, font) => { const g = bdCtx = bdCtx || document.createElement('canvas').getContext('2d'); g.font = font; if (g.measureText(s).width <= w) return s; while (s && g.measureText(s + '…').width > w) s = [...s].slice(0, -1).join(''); return s.trimEnd() + '…'; };
const bdSvg = (p, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${p.W}" height="${p.H}" viewBox="0 0 ${p.W} ${p.H}">${fontOnce(body)}</svg>`;
/* wszystko poza ekranami: tło, tytuł, numery z nazwami, ramki kart bez obudowy i strzałki */
function bdDeco(p, cards, o) {
  const u = p.u, dark = o.bg === 'dark', ink = dark ? '#f8fafc' : '#0f172a', bg = BD_BG[o.bg] || '', F = `font-family="'Segoe UI',Arial,sans-serif"`, title = String(o.title).trim(), fs = 20 * u;
  let s = bg ? `<rect width="${p.W}" height="${p.H}" fill="${bg}"/>` : '';
  if (title) s += `<text x="${bdF(p.pos[0].x)}" y="${bdF(88 * u)}" ${F} font-size="${bdF(34 * u)}" font-weight="700" fill="${ink}">${esc(bdFit(title, p.W - 112 * u, `700 ${34 * u}px 'Segoe UI',Arial`))}</text>`;
  cards.forEach((c, i) => {
    const q = p.pos[i], r = 14 * u, y = q.y - 24 * u;
    if (!c.pad) s += `<rect x="${bdF(q.x - .5)}" y="${bdF(q.y - .5)}" width="${q.w + 1}" height="${q.h + 1}" fill="none" stroke="${dark ? '#475569' : '#cbd5e1'}"/>`;
    if (o.names) s += `<circle cx="${bdF(q.x + r)}" cy="${bdF(y)}" r="${bdF(r)}" fill="${BD_COL[i % BD_COL.length]}"/><text x="${bdF(q.x + r)}" y="${bdF(y + 5 * u)}" text-anchor="middle" ${F} font-size="${bdF(14 * u)}" font-weight="700" fill="#ffffff">${i + 1}</text><text x="${bdF(q.x + r * 2 + 9 * u)}" y="${bdF(y + 7 * u)}" ${F} font-size="${bdF(fs)}" font-weight="600" fill="${ink}">${esc(bdFit(c.name, q.w - r * 2 - 9 * u, `600 ${fs}px 'Segoe UI',Arial`))}</text>`;
  });
  const L = bdRoute(p, cards), h = 9 * u;
  L.reverse().forEach(l => {   // krótkie strzałki między sąsiadami na wierzchu, bo w nich przerwa byłaby najbardziej widoczna
    const col = BD_COL[l.a % BD_COL.length], e = l.pts[l.pts.length - 1], f = l.pts[0], d = bdPath([...l.pts.slice(0, -1), [e[0] - l.dir * h, e[1]]], 12 * u);
    if (bg) s += `<path d="${d}" fill="none" stroke="${bg}" stroke-width="${bdF(7 * u)}"/>`;   // przerwa w linii, którą ta strzałka przecina
    s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${bdF(2.4 * u)}"/><circle cx="${bdF(f[0] + (l.out ? 4.5 : -4.5) * u)}" cy="${bdF(f[1])}" r="${bdF(4.5 * u)}" fill="${col}"/><path d="M${bdF(e[0])} ${bdF(e[1])}L${bdF(e[0] - l.dir * h * 1.3)} ${bdF(e[1] - h * .75)}V${bdF(e[1] + h * .75)}Z" fill="${col}"/>`;
  });
  return s;
}
/* ekrany w jednym pliku SVG nie mogą mieć tych samych identyfikatorów, bo gradienty i przycięcia trafiłyby do złych ekranów */
function bdIds(svg, k) {
  const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  return svg.replace(/\sid="([^"]+)"/g, (_, i) => ` id="${k}${i}"`).replace(/#([\w-]+)(?=["')]|&quot;|&#39;)/g, (m, i) => ids.has(i) ? '#' + k + i : m).replace(/\sfor="([^"]+)"/g, (m, i) => ids.has(i) ? ` for="${k}${i}"` : m);
}
// ekrany po kolei; zasłony „Ukryj” zamieniają się na gotowe obrazy, tak jak w PDF
async function bdEach(cards, fn) {
  const out = [];
  for (const [i, c] of cards.entries()) { const cov = await pdfCovers(c.list, c.use); try { out.push(await fn(c, cov.list, i)); } finally { cov.done(); } }
  return out;
}
const bdParts = (cards, p) => bdEach(cards, (c, list, i) => ({ svg:c.use(() => phSvg(list)).svg, x:p.pos[i].x, y:p.pos[i].y }));
async function bdFileSvg(cards, p, o) {
  const L = await bdParts(cards, p);
  return new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + bdSvg(p, bdDeco(p, cards, o) + L.map((s, i) => bdIds(s.svg, 's' + (i + 1) + '-').replace('<svg ', `<svg x="${bdF(s.x)}" y="${bdF(s.y)}" `)).join('\n'))], { type:'image/svg+xml' });
}
const bdScale = p => Math.min(+imgScale(), 12000 / Math.max(p.W, p.H), Math.sqrt(8e7 / (p.W * p.H)));   // większego obrazu przeglądarka może nie utworzyć
async function bdFilePng(cards, p, o) {
  const s = bdScale(p), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(p.W * s); c.height = Math.round(p.H * s); g.scale(s, s);
  g.drawImage(await loadImg('data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(bdSvg({ ...p, W:p.W, H:p.H }, bdDeco(p, cards, o)).replace(/width="\d+" height="\d+"/, `width="${c.width}" height="${c.height}"`))))), 0, 0, p.W, p.H);
  await bdEach(cards, async (k, list, i) => { const r = await k.use(() => phCanvas(list, s)); g.drawImage(r.c, p.pos[i].x, p.pos[i].y, k.w, k.h); });
  return encodeImage(c, 'png', 96 * s);
}
async function bdSave(cards, p, o) {
  const name = fileBase() + '-' + PB.i18n.t('plansza') + '.' + o.fmt, type = o.fmt === 'svg' ? 'image/svg+xml' : 'image/png'; let place = null;
  if (o.fmt === 'pdf') return downloadPdf(false, false, { name, make:async () => [{ panel:{ width:p.W, height:p.H, title:String(o.title).trim() || panel.title, locale:panel.locale }, elements:[], parts:[{ svg:bdSvg(p, bdDeco(p, cards, o)), x:0, y:0 }, ...await bdParts(cards, p)] }] });
  try {
    if (window.showSaveFilePicker) try { place = await savePlace(name, type); } catch (err) { if (err.name === 'AbortError') return; }   // o miejsce pytamy przed tworzeniem pliku
    toast('Tworzę planszę…');
    if (await saveBlob(await (o.fmt === 'svg' ? bdFileSvg : bdFilePng)(cards, p, o), name, place)) toast('Zapisano planszę');
  } catch (err) { console.error(err); toast('Nie udało się utworzyć planszy'); if (place) try { if (!(await place.getFile()).size) await place.remove(); } catch {} }
}
function openScreens() {
  if ($('#pst-modal') || ui.live) return;
  const load = () => structuredClone(nupTabs().map(t => ({ id:t.id, panel:t.panel, elements:t.elements })));
  let list = load(), made = {}; if (list.length < 2) return toast('Plansza potrzebuje co najmniej dwóch niepustych kart');
  const o = bdOpt = { ...bdOpt }; let cards, p;
  const build = () => { const k = o.frame + '/' + o.long; cards = made[k] = made[k] || list.map(t => bdCard(t, o)); p = bdPlan(cards, o); };
  const pic = c => c.pic = c.pic || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.use(() => phSvg(c.list)).svg);
  pstModal({
    title:'Plansza ze wszystkimi ekranami', o, ok:'Zapisz planszę', note:'Kolejność ekranów jest taka jak na pasku kart. Strzałka pokazuje, dokąd prowadzi kliknięcie, i ma kolor ekranu, z którego wychodzi. Puste karty są pomijane.',
    fields:pstSel(o, 'fmt', 'Plik', [['png', 'Obraz PNG'], ['svg', 'SVG (wektor)'], ['pdf', 'PDF (jedna strona)']]) + `<label class="fld"><span class="lbl">Tytuł planszy</span><input class="field" type="text" data-pst="title" maxlength="80" placeholder="Bez tytułu" value="${esc(o.title)}"></label>` +
      pstSel(o, 'cols', 'Ekranów w rzędzie', [['0', 'Automatycznie'], ...[1, 2, 3, 4, 5, 6, 8, 10].filter(n => n <= list.length).map(n => [String(n), String(n)])]) + pstSel(o, 'arrows', 'Strzałki przejść', [['main', 'Bez powrotów i dolnego menu'], ['all', 'Wszystkie przejścia'], ['none', 'Bez strzałek']]) + pstSel(o, 'bg', 'Tło', [['light', 'Jasne'], ['white', 'Białe'], ['dark', 'Ciemne'], ['none', 'Przezroczyste']]) +
      pstCheck(o, 'names', 'Numery i nazwy ekranów') + pstCheck(o, 'frame', 'Ramki telefonów') + pstCheck(o, 'long', 'Cała treść przewijanych ekranów'),
    show(q) {
      build(); const s = Math.min(270 / p.W, 260 / p.H), k = bdScale(p);
      q('#pst-info').textContent = o.fmt === 'png' ? `Ekrany: ${cards.length}, obraz ${Math.round(p.W * k)} × ${Math.round(p.H * k)} px` : `Ekrany: ${cards.length}, plansza ${p.W} × ${p.H} px`;
      q('#pst-view').innerHTML = `<svg width="${p.W * s}" height="${p.H * s}" viewBox="0 0 ${p.W} ${p.H}">${bdDeco(p, cards, o)}${cards.map((c, i) => `<image href="${pic(c)}" x="${p.pos[i].x}" y="${p.pos[i].y}" width="${c.w}" height="${c.h}"/>`).join('')}</svg>`;
      return true;
    },
    go:() => {
      if (o.fmt === 'png') { bdSave(cards, p, o); return; }   // gotowy obraz; w SVG i PDF treść pod zasłoną „Ukryj” zostaje
      redAsk(tabs).then(a => { if (a === 'clean') { list = load(); made = {}; build(); } if (a) bdSave(cards, p, o); });
    }
  });
}
