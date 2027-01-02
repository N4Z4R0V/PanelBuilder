'use strict';
/* =====================================================================
   IMPORT SVG JAKO EDYTOWALNE KSZTAŁTY
   Plik SVG nie trafia do panelu jako obraz: każda figura (path, rect, circle, ellipse, polygon, polyline, line, text) staje się
   osobnym elementem. Zamknięte figury to „Własny kształt” (wypełnienie i obrys z pliku), otwarte linie to linia łamana.
   Geometrię liczy sama przeglądarka (getTotalLength / getPointAtLength w ukrytym, oczyszczonym SVG), więc działają
   wszystkie polecenia ścieżek i transformacje. Teksty stają się elementami „Tekst”; obrazy i skrypty są pomijane. Wszystko trafia do jednej grupy.
   ===================================================================== */
const SVG_MAX = 300;   // maksymalna liczba figur z jednego pliku
function svgSanitize(root) {
  root.querySelectorAll('script, foreignObject, iframe, image, use').forEach(n => n.remove());
  root.querySelectorAll('style').forEach(s => { s.textContent = s.textContent.replace(/@import[^;]*;?/gi, '').replace(/url\([^)]*\)/gi, ''); });   // style zostają (klasy z Illustratora), bez importów i adresów
  root.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || /javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
}
function svgColor(cs, prop, svg, getCS) {
  let v = cs.getPropertyValue(prop);
  if (!v || v === 'none') return null;
  const m = /url\(["']?#([^"')]+)["']?\)/.exec(v);
  if (m) { const g = svg.querySelector('[id="' + m[1].replace(/"/g, '') + '"]'), st = g && g.querySelector('stop'); v = st ? getCS(st).getPropertyValue('stop-color') : ''; if (!v) return null; }
  if (/^rgba\(.*[,\/]\s*0(\.0+)?\s*\)$/.test(v) || +cs.getPropertyValue(prop + '-opacity') === 0 && cs.getPropertyValue(prop + '-opacity') !== '') return null;   // „transparent” to rgba(0, 0, 0, 0)
  const m2 = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(v);   // computed style zawsze zwraca rgb(), a toHex tego nie czyta
  return m2 ? '#' + [m2[1], m2[2], m2[3]].map(n => (+n).toString(16).padStart(2, '0')).join('') : null;
}
// zamienia tekst SVG na listę elementów PanelBuilder; zwraca { els, skipped }
function svgToElements(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  if (doc.querySelector('parsererror') || !doc.documentElement || doc.documentElement.localName !== 'svg') throw new Error('To nie jest poprawny plik SVG');
  // SVG liczymy w ukrytej ramce (sandbox bez skryptów): jego style nie mogą dotknąć interfejsu aplikacji
  const fr = document.createElement('iframe'); fr.setAttribute('sandbox', 'allow-same-origin'); fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
  fr.style.cssText = 'position:absolute;left:-99999px;top:0;width:2400px;height:2400px;border:0;';
  document.body.appendChild(fr);
  const idoc = fr.contentDocument, getCS = e => fr.contentWindow.getComputedStyle(e), svg = idoc.importNode(doc.documentElement, true); svgSanitize(svg);
  const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const vw = vb.length === 4 && vb[2] > 0 ? vb[2] : parseFloat(svg.getAttribute('width')) || 100, vh = vb.length === 4 && vb[3] > 0 ? vb[3] : parseFloat(svg.getAttribute('height')) || 100;
  const vx = vb.length === 4 ? vb[0] : 0, vy = vb.length === 4 ? vb[1] : 0;
  svg.setAttribute('width', vw); svg.setAttribute('height', vh); if (vb.length !== 4) svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
  idoc.body.style.margin = '0'; idoc.body.appendChild(svg);
  const els = []; let skipped = 0;
  // krycie razem z grupami nadrzędnymi; 0 = nie widać (np. ukryta warstwa)
  const seen = (g, cs) => { if (cs.visibility === 'hidden') return 0; let op = 1; for (let n = g; n && n !== svg.parentNode; n = n.parentNode) { const c = getCS(n); if (c.display === 'none') return 0; op *= +c.opacity; } return op; };
  try {
    const k = Math.min(1, panel.width / vw, panel.height / vh) * 1;   // duży rysunek zmniejszamy do panelu, mały zostaje w skali 1:1
    const ox = Math.round((panel.width - vw * k) / 2), oy = Math.round((panel.height - vh * k) / 2), inv = svg.getScreenCTM().inverse();
    const gid = 'g' + nextId++;
    svg.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line').forEach(g => {
      if (g.closest('defs, clipPath, mask, symbol, pattern, marker')) return;
      const cs = getCS(g), op = seen(g, cs), fill = svgColor(cs, 'fill', svg, getCS), stroke = svgColor(cs, 'stroke', svg, getCS);
      if (!(op > 0) || (!fill && !stroke)) return;
      if (els.length >= SVG_MAX) { skipped++; return; }
      let L = 0; try { L = g.getTotalLength(); } catch { return; }
      if (!(L > 0)) return;
      const n = Math.max(16, Math.min(700, Math.ceil(L / 1.5))), step = L / n, M = inv.multiply(g.getScreenCTM()), subs = []; let cur = [], prev = null;
      for (let i = 0; i <= n; i++) {
        const p = g.getPointAtLength(i * step), x = p.x * M.a + p.y * M.c + M.e, y = p.x * M.b + p.y * M.d + M.f, q = [(x - vx) * k + ox, (y - vy) * k + oy];
        if (prev && Math.hypot(q[0] - prev[0], q[1] - prev[1]) > step * k * 3 + 1) { if (cur.length > 1) subs.push(cur); cur = []; }   // skok = początek nowej części ścieżki
        cur.push(q); prev = q;
      }
      if (cur.length > 1) subs.push(cur);
      if (!subs.length) return;
      const tag = g.localName, closed = ['rect', 'circle', 'ellipse', 'polygon'].includes(tag) || (tag === 'path' && subs.every(s => Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < step * k * 2 + 1.5));
      const sw = stroke ? Math.max(.5, (parseFloat(cs.getPropertyValue('stroke-width')) || 1) * k) : 0;
      const common = { stroke:stroke || '#000000', strokeWidth:stroke ? Math.round(sw * 10) / 10 : 0, groupId:gid };
      if (op >= 0 && op < 1) common.opacity = Math.round(op * 100);
      const all = subs.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(1, Math.max(...xs) - x0), h = Math.max(1, Math.max(...ys) - y0);
      if (closed || fill) {
        const f2 = v => +v.toFixed(2), cd = subs.map(s => 'M' + s.map(p => f2((p[0] - x0) / w * 100) + ' ' + f2((p[1] - y0) / h * 100)).join('L') + 'Z').join('');
        els.push(mk('shape', { ...common, shape:'custom', cd, x:Math.round(x0), y:Math.round(y0), w:Math.round(w), h:Math.round(h), bgColor:fill || 'transparent', radius:0, dash:'solid' }));
      } else subs.forEach(s => {   // otwarta linia: linia łamana z gęstych punktów
        const e = mk('pen', { ...common, poly:true, strokeWidth:common.strokeWidth || 1, dash:'solid' }); fitPen(e, s.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10])); els.push(e);
      });
    });
    // teksty: ramkę bierzemy z getBBox (po transformacjach), a krój, rozmiar i kolor z computed style
    svg.querySelectorAll('text').forEach(g => {
      if (g.closest('defs, clipPath, mask, symbol, pattern, marker')) return;
      if (els.length >= SVG_MAX) { skipped++; return; }
      const cs = getCS(g), op = seen(g, cs); if (!(op > 0)) return;
      const lines = [...g.querySelectorAll('tspan')].filter(t => t.hasAttribute('y') || t.hasAttribute('dy') || t.hasAttribute('x')).length > 1
        ? [...g.querySelectorAll('tspan')].map(t => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean) : [g.textContent.replace(/\s+/g, ' ').trim()];
      const label = lines.join('\n'); if (!label) return;
      let bb; try { bb = g.getBBox(); } catch { return; }
      if (!(bb.width > 0 && bb.height > 0)) return;
      const M = inv.multiply(g.getScreenCTM()), c = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].map(p => [((p[0] * M.a + p[1] * M.c + M.e) - vx) * k + ox, ((p[0] * M.b + p[1] * M.d + M.f) - vy) * k + oy]);
      const xs = c.map(p => p[0]), ys = c.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
      const fs = Math.max(6, Math.round((parseFloat(cs.fontSize) || 16) * Math.hypot(M.a, M.b) * k)), fw = +cs.fontWeight >= 600 || cs.fontWeight === 'bold' ? '700' : +cs.fontWeight <= 300 ? '300' : '400';
      const anchor = cs.getPropertyValue('text-anchor');
      const e = mk('text', { label, x:Math.round(x0 - 6), y:Math.round(y0 - 2), w:Math.ceil(w) + 14, h:Math.ceil(h) + 4, fontSize:fs, fontWeight:fw, italic:cs.fontStyle === 'italic', textColor:svgColor(cs, 'fill', svg, getCS) || '#000000', textAlign:anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left', groupId:gid });
      if (op >= 0 && op < 1) e.opacity = Math.round(op * 100);
      els.push(e);
    });
    if (svg.querySelector('image, foreignObject') || doc.querySelector('image, foreignObject')) skipped++;
  } finally { fr.remove(); }
  return { els, skipped };
}
/* Zamienia plik SVG na ikonę: { s: płaskie figury z atrybutami, vb: viewBox, skipped }. Style z klas i transformacje grup są wliczone w figury,
   więc rysunek nie zależy od arkuszy ani identyfikatorów. Jeden kolor → „currentColor” (ikona przyjmuje kolor tekstu), kilka kolorów zostaje. */
const ICON_MAX = 60000;
function svgToIcon(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  if (doc.querySelector('parsererror') || !doc.documentElement || doc.documentElement.localName !== 'svg') throw new Error('To nie jest poprawny plik SVG');
  const fr = document.createElement('iframe'); fr.setAttribute('sandbox', 'allow-same-origin'); fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
  fr.style.cssText = 'position:absolute;left:-99999px;top:0;width:2400px;height:2400px;border:0;';
  document.body.appendChild(fr);
  try {
    const idoc = fr.contentDocument, getCS = e => fr.contentWindow.getComputedStyle(e), svg = idoc.importNode(doc.documentElement, true); svgSanitize(svg);
    const f3 = v => +(+v).toFixed(3), raw = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const vb = raw.length === 4 && raw.every(isFinite) && raw[2] > 0 && raw[3] > 0 ? raw : [0, 0, parseFloat(svg.getAttribute('width')) || 100, parseFloat(svg.getAttribute('height')) || 100];
    svg.setAttribute('viewBox', vb.join(' ')); svg.setAttribute('width', vb[2]); svg.setAttribute('height', vb[3]); svg.removeAttribute('style'); svg.removeAttribute('transform');
    idoc.body.style.margin = '0'; idoc.body.appendChild(svg);
    const inv = svg.getScreenCTM().inverse(), shapes = [], colors = new Set();
    const GEO = { path:['d'], rect:['x', 'y', 'width', 'height', 'rx', 'ry'], circle:['cx', 'cy', 'r'], ellipse:['cx', 'cy', 'rx', 'ry'], line:['x1', 'y1', 'x2', 'y2'], polyline:['points'], polygon:['points'] };
    svg.querySelectorAll(Object.keys(GEO).join(',')).forEach(g => {
      if (g.closest('defs, clipPath, mask, symbol, pattern, marker')) return;
      const cs = getCS(g); if (cs.visibility === 'hidden') return;
      let op = 1; for (let n = g; n && n !== svg.parentNode; n = n.parentNode) { const c = getCS(n); if (c.display === 'none') return; op *= +c.opacity; }
      const fill = svgColor(cs, 'fill', svg, getCS), sw = parseFloat(cs.getPropertyValue('stroke-width')) || 0, stroke = sw > 0 ? svgColor(cs, 'stroke', svg, getCS) : null;
      if ((!fill && !stroke) || !(op > 0)) return;
      [fill, stroke].forEach(c => c && colors.add(c));
      const M = inv.multiply(g.getScreenCTM()), m = [M.a, M.b, M.c, M.d, M.e, M.f].map(f3), a = [];
      GEO[g.localName].forEach(k => { const v = g.getAttribute(k); if (v) a.push([k, v.trim().replace(/\s+/g, ' ')]); });
      if (m.join() !== '1,0,0,1,0,0') a.push(['transform', `matrix(${m.join(' ')})`]);
      a.push(['fill', fill || 'none']); if (cs.getPropertyValue('fill-rule') === 'evenodd') a.push(['fill-rule', 'evenodd']);
      a.push(['stroke', stroke || 'none']);
      if (stroke) {
        a.push(['stroke-width', f3(sw)], ['stroke-linecap', cs.getPropertyValue('stroke-linecap')], ['stroke-linejoin', cs.getPropertyValue('stroke-linejoin')]);
        const da = cs.getPropertyValue('stroke-dasharray'); if (da && da !== 'none') a.push(['stroke-dasharray', da.replace(/px/g, '')]);
      }
      if (op < 1) a.push(['opacity', f3(op)]);
      shapes.push([g.localName, a]);
    });
    if (!shapes.length) throw new Error('W pliku SVG nie znaleziono figur do wczytania');
    const one = colors.size === 1;
    const s = shapes.map(([t, a]) => `<${t}${a.map(([k, v]) => ` ${k}="${one && (k === 'fill' || k === 'stroke') && v !== 'none' ? 'currentColor' : v}"`).join('')}/>`).join(''), box = vb.map(f3).join(' ');
    if (s.length > ICON_MAX) throw new Error('Rysunek jest zbyt złożony na ikonę – wczytaj go przez „Wczytaj → SVG” albo jako obraz');
    if (!iconSafe(s, box)) throw new Error('Nie udało się wczytać SVG');
    return { s, vb:box, skipped:!!doc.querySelector('image, foreignObject, text, use, clipPath, mask') };
  } finally { fr.remove(); }
}
function importSvgText(text) {
  let r; try { r = svgToElements(text); } catch (err) { return toast(err.message || 'Nie udało się wczytać SVG'); }
  if (!r.els.length) return toast('W pliku SVG nie znaleziono figur do wczytania');
  elements.push(...r.els); commit(); setSel(r.els.map(e => e.id)); refresh();
  toast('Wczytano SVG: ' + r.els.length + (r.skipped ? ' (pominięto obrazy lub nadmiar figur)' : ''));
}
$('#svg-loader').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 5 * 1024 * 1024) return toast('Plik SVG jest za duży (maks. 5 MB)');
  const r = new FileReader(); r.onload = ev => importSvgText(String(ev.target.result)); r.onerror = () => toast('Nie udało się odczytać pliku'); r.readAsText(f);
});
